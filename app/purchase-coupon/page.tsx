"use client";

import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import {
  checkoutUrls,
  loadInvoice,
  money,
  prepareCheckout,
  type Invoice,
} from "./payment-client";

export default function Page() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <PurchaseCoupon />
    </Suspense>
  );
}

export function PurchaseCoupon() {
  const searchParams = useSearchParams();
  const directId = searchParams.get("order");
  const id = directId || searchParams.get("id") || "";
  const kind = directId ? "direct" : "legacy";
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [loading, setLoading] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const busy = useRef(false);
  const request = useRef<AbortController | null>(null);
  const fallbackTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cancelFallback = useCallback(() => {
    if (fallbackTimer.current) clearTimeout(fallbackTimer.current);
    fallbackTimer.current = null;
  }, []);
  const refresh = useCallback(async () => {
    cancelFallback();
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setLoading(true);
    setError("");
    try {
      const next = await loadInvoice(id, kind, controller.signal);
      if (!controller.signal.aborted) setInvoice(next);
    } catch (error) {
      if (!controller.signal.aborted) {
        setInvoice(null);
        setError(
          error instanceof Error
            ? error.message
            : "Unable to load payment. Please retry.",
        );
      }
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, [id, kind, cancelFallback]);

  useEffect(() => {
    setInvoice(null);
    busy.current = false;
    setIsLoading(false);
    void refresh();
    const returned = () => {
      if (document.visibilityState === "hidden") {
        cancelFallback();
        return;
      }
      // Returning from ABA refreshes status without starting another checkout.
      if (!busy.current) void refresh();
    };
    document.addEventListener("visibilitychange", returned);
    window.addEventListener("pageshow", returned);
    return () => {
      request.current?.abort();
      cancelFallback();
      document.removeEventListener("visibilitychange", returned);
      window.removeEventListener("pageshow", returned);
    };
  }, [refresh, cancelFallback]);

  const handlePayNow = async () => {
    if (!invoice || !invoice.canPay || busy.current) return;
    busy.current = true;
    setIsLoading(true);
    setError("");
    cancelFallback();
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    try {
      const result = await prepareCheckout(invoice, controller.signal);
      if (controller.signal.aborted) return;
      if ("updated" in result) {
        setInvoice(result.updated);
        setError(
          result.updated.canPay
            ? "Payment details changed. Review the updated amount, then select Pay Now again."
            : "",
        );
        return;
      }
      const { app, fallback } = checkoutUrls(result.checkout);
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
        setIsLoading(false);
      }
    }
  };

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
          <div className="flex items-start justify-between mb-4">
            <h1 className="text-4xl font-bold">Invoice</h1>
          </div>

          {/* Company info */}
          <div className="flex items-center justify-between mb-4">
            <div>
              <div className="text-gray-600 text-xs mb-1">
                SUNTEL TECHNOLOGY (CAMBODIA) CO., LTD.
              </div>
              <div className="text-gray-600 text-xs mb-1">
                VAT No.: K003-902405242
              </div>
              <div className="text-gray-600 text-xs">010957098</div>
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
          <div className="grid grid-cols-3 gap-4 mb-4">
            <div>
              <div className="text-gray-600 text-xs mb-1">Billed to</div>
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
              <div className="text-gray-600 text-xs mb-1">Invoice Number</div>
              <div className="font-semibold text-sm break-words">
                {invoice.orderId}
              </div>
            </div>
            <div>
              <div className="text-gray-600 text-xs mb-1">Payment Method</div>
              <div className="font-semibold text-sm">ABA Pay</div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 mb-3">
            <div>
              <div className="text-gray-600 text-xs mb-1">Issue Date</div>
              <div className="font-semibold text-sm">
                {formatDate(invoice.date)}
              </div>
            </div>
            <div>
              <div className="text-gray-600 text-xs mb-1">Date Due</div>
              <div className="font-semibold text-sm">
                {formatDate(invoice.dueDate)}
              </div>
            </div>
          </div>

          {/* Divider */}
          <div className="border-t border-gray-200 mb-3"></div>

          {/* Item details table */}
          <div className="mb-2">
            <div className="grid grid-cols-6 gap-2 text-gray-600 text-xs font-medium mb-3">
              <div className="col-span-3 text-xs">ITEM DETAIL</div>
              <div className="col-span-1 text-center text-xs">QTY</div>
              <div className="col-span-2 text-right text-xs">AMOUNT (USD)</div>
            </div>

            <div className="border-t border-gray-200 mb-3"></div>
            {invoice.items.map((item, index) => (
              <div key={index} className="grid grid-cols-6 gap-2 text-sm mb-3">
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
            <div className="space-y-2">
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
                          ? "Deposit due now"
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
          {invoice.canPay && (
            <button
              disabled={isLoading || loading}
              className="h-12 w-full bg-blue-700 text-white text-lg font-semibold rounded-full hover:bg-blue-800 disabled:bg-gray-500 transition-colors"
              onClick={handlePayNow}
            >
              {isLoading ? "Loading..." : "Pay Now"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
