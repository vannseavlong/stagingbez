"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  checkoutUrls,
  createCheckoutOperation,
  loadInvoice,
  money,
  prepareCheckout,
  type Invoice,
  type PaymentReceipt,
  type CheckoutOperation,
} from "@/lib/payment-client";

const WEB_CHECK_INTERVAL_MS = 5000;

type DisplayedQr = {
  image: string; expiresAt: number; compact?: boolean; app: string;
  attemptId: number; version: number | undefined; web: boolean;
};

const canKeepQr = (qr: DisplayedQr, invoice: Invoice) =>
  invoice.canPay && invoice.webCheckout !== "EXPIRED" &&
  qr.attemptId === invoice.attemptId && qr.version === invoice.version;

const needsExpiryRetry = (invoice: Invoice, attemptId: number | undefined) =>
  invoice.attemptId === attemptId && invoice.canPay && invoice.webCheckout === "AVAILABLE";

export default function PaymentInvoice({
  id,
  kind,
}: {
  id: string;
  kind: Invoice["kind"];
}) {
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [loading, setLoading] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [showInvoice, setShowInvoice] = useState(false);
  const [qrNow, setQrNow] = useState(0);
  const [qr, setQr] = useState<DisplayedQr | null>(null);
  const [expiredWebStatus, setExpiredWebStatus] = useState<"checking" | "retry" | null>(null);
  const viewedAttempt = useRef<number | undefined>(undefined);
  const [receipt, setReceipt] = useState<PaymentReceipt | null>(null);
  const busy = useRef(false);
  const request = useRef<{ controller: AbortController; invoice?: Promise<Invoice | undefined> } | null>(null);
  const syncWebCheckTimer = useRef<(() => void) | null>(null);
  const fallbackTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const operation = useRef<CheckoutOperation | null>(null);
  const storageKey = `direct-sale-checkout:${id}`;
  const saveOperation = (value: CheckoutOperation | null) => {
    operation.current = value;
    try {
      if (value) window.sessionStorage.setItem(storageKey, JSON.stringify(value));
      else window.sessionStorage.removeItem(storageKey);
    } catch {
      // Storage can be disabled. The server also exposes unfinished retry operations.
    }
  };
  const cancelFallback = useCallback(() => {
    if (fallbackTimer.current) clearTimeout(fallbackTimer.current);
    fallbackTimer.current = null;
  }, []);
  const refresh = useCallback((checkWebQr = false) => {
    cancelFallback();
    request.current?.controller.abort();
    const controller = new AbortController();
    const attemptId = viewedAttempt.current;
    if (!checkWebQr) setLoading(true);
    setError("");
    const invoice = loadInvoice(id, kind, controller.signal, attemptId, checkWebQr)
      .then(next => {
        if (controller.signal.aborted) return undefined;
        setInvoice(next);
        if (next.receipt && next.receipt.attemptId === attemptId) {
          setReceipt(next.receipt);
          viewedAttempt.current = undefined;
          setQr(null);
          setExpiredWebStatus(null);
        } else {
          setQr(current => current && canKeepQr(current, next) ? current : null);
          if (!checkWebQr) {
            setExpiredWebStatus(current => current === "retry" && !needsExpiryRetry(next, attemptId) ? null : current);
          }
        }
        return next;
      })
      .catch(error => {
        if (controller.signal.aborted) return undefined;
        if (viewedAttempt.current === undefined) {
          setInvoice(null);
          setQr(null);
        }
        setError(
          error instanceof Error
            ? error.message
            : "Unable to load payment. Please retry.",
        );
        return undefined;
      })
      .finally(() => {
        if (request.current?.controller === controller) {
          request.current = null;
          setLoading(false);
        }
      });
    request.current = { controller, invoice };
    return invoice;
  }, [id, kind, cancelFallback]);

  const finishExpiredWebQr = useCallback(async () => {
    const attemptId = viewedAttempt.current;
    if (attemptId === undefined) return;
    setExpiredWebStatus("checking");
    const pending = request.current;
    if (pending?.invoice) {
      await pending.invoice;
      if (pending.controller.signal.aborted || viewedAttempt.current !== attemptId) return;
    }
    const next = await refresh();
    if (viewedAttempt.current === attemptId) {
      setExpiredWebStatus(!next || needsExpiryRetry(next, attemptId) ? "retry" : null);
    }
  }, [refresh]);

  useEffect(() => {
    setInvoice(null);
    setQr(null);
    setExpiredWebStatus(null);
    setShowInvoice(false);
    operation.current = null;
    viewedAttempt.current = undefined;
    setReceipt(null);
    if (kind === "direct") {
      try {
        const saved = JSON.parse(
          window.sessionStorage.getItem(`direct-sale-checkout:${id}`) || "null",
        );
        if (
          saved &&
          typeof saved.requestId === "string" &&
          Number.isSafeInteger(saved.attemptId) &&
          Number.isSafeInteger(saved.quoteVersion) &&
          typeof saved.retry === "boolean"
        ) operation.current = saved;
      } catch {
        // A fresh page can recover an unfinished retry from the invoice response.
      }
    }
    busy.current = false;
    setIsLoading(false);
    void refresh();
    const returned = () => {
      if (document.visibilityState === "hidden") {
        cancelFallback();
        syncWebCheckTimer.current?.();
        return;
      }
      // Returning from ABA refreshes status without starting another checkout.
      if (!busy.current && !request.current) void refresh();
      syncWebCheckTimer.current?.();
    };
    document.addEventListener("visibilitychange", returned);
    window.addEventListener("pageshow", returned);
    return () => {
      viewedAttempt.current = undefined;
      request.current?.controller.abort();
      request.current = null;
      cancelFallback();
      document.removeEventListener("visibilitychange", returned);
      window.removeEventListener("pageshow", returned);
    };
  }, [refresh, cancelFallback, id, kind]);

  useEffect(() => {
    if (!qr) return;
    const expiry = setTimeout(() => {
      setQr(null);
      if (qr.web) void finishExpiredWebQr();
      else void refresh();
    }, Math.max(0, qr.expiresAt - Date.now()));
    let webStatus: ReturnType<typeof setTimeout> | undefined;
    let nextCheckAt: number | undefined;
    let disposed = false;
    const scheduleWebCheck = () => {
      clearTimeout(webStatus);
      if (disposed || nextCheckAt === undefined || viewedAttempt.current !== qr.attemptId ||
          document.visibilityState !== "visible" || nextCheckAt >= qr.expiresAt || Date.now() >= qr.expiresAt) return;
      webStatus = setTimeout(async () => {
        if (document.visibilityState !== "visible") return;
        const dueAt = nextCheckAt;
        nextCheckAt = undefined;
        // If an invoice refresh is in progress, run the overdue check when it finishes.
        const current = request.current?.invoice;
        const latest = current ? await current : undefined;
        if (disposed || viewedAttempt.current !== qr.attemptId || Date.now() >= qr.expiresAt ||
            (latest && !canKeepQr(qr, latest))) return;
        if (document.visibilityState !== "visible") {
          nextCheckAt = dueAt;
          return;
        }
        const next = !busy.current && !request.current ? await refresh(true) : undefined;
        const wait = next?.nextCheckInMs ?? WEB_CHECK_INTERVAL_MS;
        nextCheckAt = Date.now() + Math.max(10, Math.min(wait, WEB_CHECK_INTERVAL_MS));
        scheduleWebCheck();
      }, Math.max(0, nextCheckAt - Date.now()));
    };
    if (qr.web && !showInvoice) {
      nextCheckAt = Date.now() + WEB_CHECK_INTERVAL_MS;
      syncWebCheckTimer.current = scheduleWebCheck;
      scheduleWebCheck();
    }
    const legacyStatus = qr.web ? undefined : setInterval(() => {
      if (!showInvoice && document.visibilityState === "visible" && Date.now() < qr.expiresAt &&
          !busy.current && !request.current) void refresh();
    }, 15000);
    // Use elapsed wall time so a background tab cannot extend the countdown.
    const countdown = setInterval(() => setQrNow(Date.now()), 1000);
    return () => {
      disposed = true;
      if (syncWebCheckTimer.current === scheduleWebCheck) syncWebCheckTimer.current = null;
      clearTimeout(expiry);
      clearTimeout(webStatus);
      clearInterval(legacyStatus);
      clearInterval(countdown);
    };
  }, [qr, refresh, showInvoice, finishExpiredWebQr]);

  const handlePayNow = async () => {
    if (
      !invoice ||
      (!invoice.canPay && !invoice.retryRequestId) ||
      busy.current || expiredWebStatus
    ) return;
    busy.current = true;
    setIsLoading(true);
    setError("");
    cancelFallback();
    request.current?.controller.abort();
    const controller = new AbortController();
    request.current = { controller };
    try {
      if (invoice.kind === "direct" && invoice.attemptId) {
        if (operation.current?.quoteVersion !== invoice.version ||
            (invoice.webCheckout && operation.current?.attemptId !== invoice.attemptId)) saveOperation(null);
        if (invoice.retryRequestId && operation.current?.requestId !== invoice.retryRequestId) {
          saveOperation(createCheckoutOperation(invoice));
        }
        if (!operation.current) saveOperation(createCheckoutOperation(invoice));
      }
      let result = await prepareCheckout(
        invoice, controller.signal, operation.current || undefined,
      );
      // Each response advances one durable step. Network failures retain the same operation.
      for (let step = 0; "pending" in result && step < 5; step++) {
        if (controller.signal.aborted) return;
        result = await prepareCheckout(
          invoice, controller.signal, operation.current || undefined,
        );
      }
      if (controller.signal.aborted) return;
      if ("pending" in result) {
        setError("Payment is still being checked. Try again to continue.");
        return;
      }
      if ("updated" in result) {
        const attemptedPayment = operation.current?.retry ? operation.current.attemptId : undefined;
        saveOperation(null);
        setQr(null);
        setInvoice(result.updated);
        if (result.updated.receipt && result.updated.receipt.attemptId === attemptedPayment) {
          viewedAttempt.current = undefined;
          setReceipt(result.updated.receipt);
          return;
        }
        setError(
          result.message || (result.updated.canPay
            ? "Payment details changed. Review the updated amount, then select Pay Now again."
            : ""),
        );
        return;
      }
      const targets = checkoutUrls(result.checkout);
      const { app, fallback } = targets;
      saveOperation(null);
      if (invoice.kind === "direct" && invoice.attemptId) {
        const { qrChannel } = result.checkout;
        const web = !!targets.qr && (qrChannel === undefined
          ? !!invoice.webCheckout && invoice.qrChannel !== "SHARED"
          : qrChannel === "WEB");
        // Keep the attempt ID for retries made before the invoice refreshes.
        setInvoice({
          ...invoice,
          attemptId: result.checkout.id || invoice.attemptId,
          checkoutStarted: true,
          retryRequestId: undefined,
          ...(web ? { webCheckout: "AVAILABLE", qrChannel: "WEB" } : {}),
          canPay: true,
        });
        if (targets.qr && app) {
          viewedAttempt.current = result.checkout.id || invoice.attemptId;
          setQrNow(Date.now());
          setQr({ ...targets.qr, app, attemptId: result.checkout.id || invoice.attemptId, version: invoice.version, web });
          setShowInvoice(false);
          return;
        }
      }
      const start = Date.now();
      window.location.assign(app || fallback!);
      if (app && fallback)
        fallbackTimer.current = setTimeout(() => {
          if (
            document.visibilityState === "visible" &&
            Date.now() - start < 2200
          )
            window.location.assign(fallback);
        }, 1500);
    } catch (error) {
      if (!controller.signal.aborted)
        setError(
          error instanceof Error
            ? error.message
            : "Unable to start payment. Please retry.",
        );
    } finally {
      if (!controller.signal.aborted) {
        busy.current = false;
        request.current = null;
        setIsLoading(false);
      }
    }
  };

  if (receipt) {
    const paidAt = receipt.paidAt && Number.isFinite(Date.parse(receipt.paidAt))
      ? new Intl.DateTimeFormat("en-GB", {
          dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Phnom_Penh",
        }).format(new Date(receipt.paidAt))
      : null;
    return (
      <main className="min-h-screen bg-gray-900 px-2 py-4 flex items-center justify-center">
        <section className="w-full max-w-md rounded-3xl bg-white px-8 py-8">
          <h1 className="text-2xl font-bold" role="status">Successful Payment</h1>
          <dl className="mt-6 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
            <dt>Payment amount</dt><dd className="text-right font-semibold">{money(receipt.amountCents)}</dd>
            <dt>Payment method</dt><dd className="text-right">ABA KHQR</dd>
            {receipt.reference && <><dt>Transaction reference</dt><dd className="break-all text-right">{receipt.reference}</dd></>}
            {paidAt && <><dt>Confirmed at (Cambodia time)</dt><dd className="text-right">{paidAt}</dd></>}
          </dl>
          <button className="mt-8 w-full rounded-full bg-blue-700 px-8 py-3 font-semibold text-white"
            onClick={() => { setReceipt(null); setShowInvoice(true); }}>
            Done
          </button>
        </section>
      </main>
    );
  }
  if (!invoice)
    return (
      <div className="text-center mt-25 space-y-4">
        <p role="status">
          {loading ? "Please wait..." : error || "Payment link not found."}
        </p>
        {!loading && (
          <button
            className="bg-blue-700 text-white rounded-full px-8 py-3"
            onClick={() => refresh()}
          >
            Retry
          </button>
        )}
      </div>
    );
  if (qr && invoice.canPay && !showInvoice) {
    const seconds = Math.max(0, Math.ceil((qr.expiresAt - qrNow) / 1000));
    const days = Math.floor(seconds / 86400);
    const timeLeft = [Math.floor(seconds / 3600) % 24, Math.floor(seconds / 60) % 60, seconds % 60]
      .map(value => String(value).padStart(2, "0")).join(":");
    const countdown = days ? `${days} ${days === 1 ? "day" : "days"} ${timeLeft}` : timeLeft;
    return (
      <div className="min-h-screen bg-gray-900 px-2 py-4 flex items-center justify-center">
        <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden px-8 py-6">
          <button type="button" onClick={() => setShowInvoice(true)}
            className="mb-6 text-sm font-semibold text-blue-700">
            ← Back to invoice
          </button>
          <div className="text-center">
            {qr.compact && <div className="mb-1 text-xl font-bold text-[#00566b]">ABA PAY</div>}
            <Image src={qr.image} alt="Scan to pay this invoice with KHQR" width={qr.compact ? 240 : 216} height={qr.compact ? 240 : 448}
              unoptimized className={qr.compact ? "mx-auto h-auto w-[240px] max-w-full" : "mx-auto h-auto w-auto max-w-full"} />
            <p className="mt-4 text-sm text-gray-600">
              QR expires in <span role="timer" aria-label="QR time remaining" className="font-semibold tabular-nums">{countdown}</span>
            </p>
            <a href={qr.app} className="mt-4 inline-block font-semibold text-blue-700 md:hidden">Open ABA Mobile</a>
            {(error || invoice.message) && <p role="status" className="mt-4 text-sm">{error || invoice.message}</p>}
          </div>
        </div>
      </div>
    );
  }
  const subtotal = (invoice.subtotalCents / 100).toFixed(2);
  const vat = (invoice.vatCents / 100).toFixed(2);
  const total = (invoice.totalCents / 100).toFixed(2);
  const formatDate = (date?: string) => {
    if (!date || !Number.isFinite(Date.parse(date))) return "—";
    return new Date(date).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      timeZone: "Asia/Phnom_Penh",
    });
  };
  return (
    <div className="min-h-screen bg-gray-900 px-2 py-4 flex items-center justify-center">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden">
        {/* Invoice content */}
        <div className="px-4 py-4">
          {/* Header */}
          <div className="flex items-start justify-between mb-6">
            <h1 className="text-4xl font-bold">Invoice</h1>
          </div>

          {/* Company info */}
          <div className="flex items-center justify-between mb-8">
            <div>
              <div className="text-gray-600 text-xs mb-1">
                SUNTEL TECHNOLOGY (CAMBODIA) CO., LTD.
              </div>
              <div className="text-gray-600 text-xs mb-1">
                VAT No.: K003-902405242
              </div>
              <div className="text-gray-600 text-xs">023922220</div>
            </div>
            <div className="w-16 h-16 relative shrink-0">
              <Image
                src="/images/new-beasy.png"
                alt="Logo"
                fill
                className="rounded-lg"
              />
            </div>
          </div>
          {/* Invoice details grid */}
          <div className="grid grid-cols-3 gap-6 mb-6">
            <div>
              <div className="text-gray-600 text-xs mb-2">Billed to</div>
              <div className="font-semibold mb-1 text-sm">
                {invoice.customer}
              </div>
              {invoice.phone && (
                <div className="text-gray-600 text-sm">{invoice.phone}</div>
              )}
              {invoice.customerVatNo && (
                <div className="text-gray-600 text-xs">
                  VAT No.: {invoice.customerVatNo}
                </div>
              )}
            </div>
            <div>
              <div className="text-gray-600 text-xs mb-2">Invoice Number</div>
              <div className="font-semibold text-sm break-words">
                {invoice.orderId}
              </div>
            </div>
            <div>
              <div className="text-gray-600 text-xs mb-2">Payment Method</div>
              <div className="font-semibold text-sm">
                {invoice.kind === "direct" ? "ABA KHQR" : "ABA Pay"}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-6 mb-8">
            <div>
              <div className="text-gray-600 text-xs mb-2">Issue Date</div>
              <div className="font-semibold text-sm">
                {formatDate(invoice.date)}
              </div>
            </div>
            <div>
              <div className="text-gray-600 text-xs mb-2">Date Due</div>
              <div className="font-semibold text-sm">
                {formatDate(invoice.dueDate)}
              </div>
            </div>
          </div>

          {/* Divider */}
          <div className="border-t border-gray-200 mb-6"></div>

          {/* Item details table */}
          <div className="mb-6">
            <div className="grid grid-cols-6 gap-2 text-gray-600 text-xs font-medium mb-4">
              <div className="col-span-3 text-xs">ITEM DETAIL</div>
              <div className="col-span-1 text-center text-xs">QTY</div>
              <div className="col-span-2 text-right text-xs">AMOUNT (USD)</div>
            </div>

            <div className="border-t border-gray-200 mb-5"></div>
            {invoice.items.map((item, index) => (
              <div key={index} className="grid grid-cols-6 gap-2 text-sm mb-6">
                <div className="col-span-3 text-sm">{item.name}</div>
                <div className="col-span-1 text-center text-sm">
                  {item.quantity}
                </div>
                <div className="col-span-2 text-right text-sm">
                  {item.amountCents === undefined
                    ? "—"
                    : money(item.amountCents)}
                </div>
              </div>
            ))}

            {/* Subtotal and VAT */}
            <div className="space-y-3">
              {invoice.adjustments?.map((row) => (
                <div key={row.label} className="flex text-sm">
                  <div className="flex flex-1 justify-end">
                    <div className="text-gray-600 text-sm">{row.label}</div>
                  </div>
                  <div className="w-17.5 flex justify-end">
                    <div className="font-medium text-sm">
                      {row.cents < 0
                        ? `−${money(-row.cents)}`
                        : money(row.cents)}
                    </div>
                  </div>
                </div>
              ))}
              <div className="flex text-sm gap-4">
                <div className="flex flex-1 justify-end">
                  <div className="text-gray-600 text-sm">Subtotal</div>
                </div>
                <div className="w-17.5 flex justify-end">
                  <div className="font-medium text-sm">${subtotal}</div>
                </div>
              </div>
              <div className="flex text-sm">
                <div className="flex flex-1 justify-end">
                  <div className="text-gray-600 text-sm">
                    {invoice.vatPercent === undefined
                      ? "VAT"
                      : `VAT (${invoice.vatPercent}%)`}
                  </div>
                </div>
                <div className="w-17.5 flex justify-end">
                  <div className="font-medium text-sm">${vat}</div>
                </div>
              </div>
              <div className="flex text-sm">
                <div className="flex flex-1 justify-end">
                  <div className="text-gray-600 text-sm">Total</div>
                </div>
                <div className="w-17.5 flex justify-end">
                  <div className="font-medium text-sm">${total}</div>
                </div>
              </div>
              {invoice.paidCents > 0 && (
                <>
                  <div className="flex text-sm">
                    <div className="flex flex-1 justify-end">
                      <div className="text-gray-600 text-sm">Amount paid</div>
                    </div>
                    <div className="w-17.5 flex justify-end">
                      <div className="font-medium text-sm">
                        {money(invoice.paidCents)}
                      </div>
                    </div>
                  </div>
                  <div className="flex text-sm">
                    <div className="flex flex-1 justify-end">
                      <div className="text-gray-600 text-sm">Balance due</div>
                    </div>
                    <div className="w-17.5 flex justify-end">
                      <div className="font-medium text-sm">
                        {money(invoice.balanceCents)}
                      </div>
                    </div>
                  </div>
                </>
              )}
              {invoice.kind === "direct" &&
                invoice.canPay &&
                (invoice.purpose === "DEPOSIT" ||
                  invoice.dueCents !== invoice.balanceCents) && (
                  <div className="flex text-sm">
                    <div className="flex flex-1 justify-end">
                      <div className="text-gray-600 text-sm">
                        {invoice.purpose === "DEPOSIT"
                          ? invoice.depositPercent === 100
                            ? "Full payment due now"
                            : "Deposit due now"
                          : "Balance due now"}
                      </div>
                    </div>
                    <div className="w-17.5 flex justify-end">
                      <div className="font-medium text-sm">
                        {money(invoice.dueCents)}
                      </div>
                    </div>
                  </div>
                )}
            </div>
          </div>
        </div>

        {/* Pay Now button */}
        <div className="px-8 pb-8">
          {(error || invoice.message) && (
            <p role="status" className="text-sm text-center mb-4">
              {error || invoice.message}
            </p>
          )}
          {qr && invoice.canPay && (
            <button type="button" onClick={() => setShowInvoice(false)}
              className="h-12 w-full bg-blue-700 text-white text-lg font-semibold rounded-full hover:bg-blue-800 transition-colors">
              Back to payment
            </button>
          )}
          {expiredWebStatus === "checking" && <p role="status" className="text-sm text-center">Checking payment status…</p>}
          {expiredWebStatus === "retry" && (
            <button type="button" onClick={() => void finishExpiredWebQr()}
              className="h-12 w-full bg-blue-700 text-white text-lg font-semibold rounded-full hover:bg-blue-800">
              Retry status
            </button>
          )}
          {!qr && !expiredWebStatus && (invoice.canPay || invoice.retryRequestId) && (
            <button
              disabled={isLoading || loading}
              className="h-12 w-full bg-blue-700 text-white text-lg font-semibold rounded-full hover:bg-blue-800 disabled:bg-gray-500 transition-colors"
              onClick={handlePayNow}
            >
              {isLoading ? "Loading..." : invoice.webCheckout === "PROCESSING" ? "Try again"
                : invoice.webCheckout === "EXPIRED" ? "Get a new QR" : "Pay Now"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
