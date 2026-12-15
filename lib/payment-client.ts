export type PaymentReceipt = {
  attemptId: number;
  amountCents: number;
  reference?: string;
  paidAt?: string;
};
export type Invoice = {
  receipt?: PaymentReceipt;
  kind: "direct" | "legacy";
  id: string;
  orderId: string;
  version?: number;
  attemptId?: number;
  nextCheckInMs?: number;
  checkoutStarted?: boolean;
  retryRequestId?: string;
  webCheckout?: "READY" | "AVAILABLE" | "PROCESSING" | "PRINT_ONLY" | "EXPIRED" | "ADMIN_REQUIRED";
  qrChannel?: "WEB" | "PRINT" | "SHARED" | null;
  customer: string;
  customerAddress?: string;
  customerVatNo?: string;
  phone?: string;
  date?: string;
  dueDate?: string;
  expiry?: string;
  items: { name: string; quantity: number; amountCents?: number }[];
  adjustments?: { label: string; cents: number }[];
  subtotalCents: number;
  vatCents: number;
  vatPercent?: number;
  totalCents: number;
  paidCents: number;
  dueCents: number;
  balanceCents: number;
  purpose?: string;
  depositPercent?: number;
  canPay: boolean;
  message: string;
};
export type Checkout = {
  abapay_deeplink?: string;
  checkout_qr_url?: string;
  qrImage?: string;
  qrImageLayout?: "compact";
  qrChannel?: NonNullable<Invoice["qrChannel"]>;
  expiresAt?: string;
  id?: number;
};
export type CheckoutOperation = {
  requestId: string;
  attemptId: number;
  quoteVersion: number;
  retry: boolean;
};
export function createCheckoutOperation(invoice: Invoice): CheckoutOperation {
  // getRandomValues also works on local HTTP test sites where randomUUID is unavailable.
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;
  const hex = Array.from(bytes, (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
  const requestId = `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  return {
    requestId: invoice.retryRequestId || requestId,
    attemptId: invoice.attemptId!,
    quoteVersion: invoice.version!,
    retry: !!invoice.retryRequestId || invoice.webCheckout === "EXPIRED" ||
      (!invoice.webCheckout && !!invoice.checkoutStarted),
  };
}
export class PaymentError extends Error {
  constructor(
    message: string,
    public code = "",
  ) {
    super(message);
  }
}
const BASE_URL = (
  process.env.NEXT_PUBLIC_API_BASE_URL || "https://api.beasy.info/api"
).replace(/\/$/, "");

export async function paymentRequest(
  path: string,
  body?: unknown,
  signal?: AbortSignal,
) {
  const controller = new AbortController();
  const abort = () => controller.abort();
  signal?.addEventListener("abort", abort, { once: true });
  if (signal?.aborted) abort();
  const timer = setTimeout(abort, 25000);
  try {
    const response = await fetch(`${BASE_URL}/${path}`, {
      method: body === undefined ? "GET" : "POST",
      headers: { "Content-Type": "application/json" },
      cache: "no-store",
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      signal: controller.signal,
    });
    const json = await response.json();
    if (
      !response.ok ||
      json.success === false ||
      json.status === false ||
      json.code === "ERROR"
    ) {
      throw new PaymentError(
        json.message || "Payment could not be loaded. Please retry.",
        json.code,
      );
    }
    const data = json.data ?? json;
    if (data.errorMessage) throw new PaymentError(data.errorMessage);
    return data;
  } catch (error) {
    if (error instanceof PaymentError) throw error;
    throw new PaymentError("Unable to connect. Please retry.");
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", abort);
  }
}
const validCents = (value: unknown) => {
  const result = Number(value);
  if (value == null || !Number.isSafeInteger(result) || result < 0)
    throw new PaymentError(
      "Payment amount is unavailable. Please contact support.",
    );
  return result;
};
const dollars = (value: unknown) => {
  if (value == null || !Number.isFinite(Number(value)))
    throw new PaymentError(
      "Payment amount is unavailable. Please contact support.",
    );
  return validCents(Math.round(Number(value) * 100));
};
export const money = (value: number) => `$${(value / 100).toFixed(2)}`;

export async function loadInvoice(
  id: string,
  kind: Invoice["kind"],
  signal?: AbortSignal,
  receiptAttemptId?: number,
  checkWebQr = false,
): Promise<Invoice> {
  if (
    !id ||
    (kind === "direct"
      ? !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id)
      : !/^\d+$/.test(id))
  ) {
    throw new PaymentError("Payment link not found.");
  }
  if (kind === "direct") {
    const publicId = encodeURIComponent(id);
    const data = checkWebQr && receiptAttemptId !== undefined
      ? await paymentRequest(`payment/aba/checkout/direct-sale/${publicId}/status`,
          { attemptId: receiptAttemptId }, signal)
      : await paymentRequest(`guest/direct-sale-payment/${publicId}/detail` +
          (receiptAttemptId === undefined ? "" : `?attemptId=${receiptAttemptId}`), undefined, signal);
    const cancelled = ["CANCELLED", "REJECTED"].includes(data.orderStatus);
    const paidCents = validCents(data.paidCents);
    const totalCents = validCents(data.totalCents);
    const dueCents = data.payment ? validCents(data.payment.amountCents) : 0;
    const webCheckout: Invoice["webCheckout"] = data.payment?.webCheckout;
    const qrChannel: Invoice["qrChannel"] = data.payment?.qrChannel;
    const canPay =
      !cancelled &&
      !data.checkoutBlocked &&
      paidCents < totalCents &&
      dueCents > 0 &&
      qrChannel !== "PRINT" &&
      (!webCheckout || ["READY", "AVAILABLE", "EXPIRED"].includes(webCheckout)) &&
      !["CLOSING", "CLOSED", "PAID"].includes(data.payment.state);
    return {
      kind,
      id,
      orderId: data.invoiceNumber || `DS-${data.bulkOrderId}`,
      receipt: receiptAttemptId !== undefined && data.receipt?.attemptId === receiptAttemptId
        ? { attemptId: receiptAttemptId, amountCents: validCents(data.receipt.amountCents),
            reference: data.receipt.reference || undefined, paidAt: data.receipt.paidAt || undefined }
        : undefined,
      version: data.quoteVersion,
      attemptId: data.payment?.id,
      nextCheckInMs: checkWebQr && Number.isSafeInteger(data.nextCheckInMs) && data.nextCheckInMs >= 0
        ? data.nextCheckInMs : undefined,
      checkoutStarted: data.payment?.started,
      retryRequestId: data.payment?.retryRequestId,
      webCheckout,
      qrChannel,
      customer: data.customer?.name || "Customer",
      customerAddress: data.customer?.address || undefined,
      customerVatNo: data.customer?.vatNo || undefined,
      date: data.issuedAt || undefined,
      dueDate: data.dueAt || undefined,
      items: data.quote.items.map(
        (
          item: {
            name?: string;
            option?: string;
            quantity: number;
            amountCents: number;
          },
          index: number,
        ) => ({
          name: [item.name || `Service ${index + 1}`, item.option]
            .filter(Boolean)
            .join(" · "),
          quantity: item.quantity,
          amountCents: validCents(item.amountCents),
        }),
      ),
      adjustments: [
        { label: "Discount", cents: -validCents(data.quote.discountCents) },
        {
          label: "Additional fee",
          cents: validCents(data.quote.fees.additionalCents),
        },
        {
          label: "Transport fee",
          cents: validCents(data.quote.fees.transportCents),
        },
        {
          label: "Service fee",
          cents: validCents(data.quote.fees.serviceCents),
        },
      ].filter((row) => row.cents !== 0),
      subtotalCents: validCents(data.quote.subtotalCents),
      vatCents: validCents(data.quote.vatCents),
      vatPercent: 10,
      totalCents,
      paidCents,
      dueCents,
      balanceCents: validCents(data.balanceCents),
      purpose: data.payment?.purpose,
      depositPercent: data.quote.depositPercent,
      canPay,
      message: cancelled
        ? "This order is cancelled."
        : data.checkoutBlocked
          ? "Payment is being updated. Please retry later."
          : paidCents >= totalCents
            ? "Payment received. Thank you."
            : !data.payment
              ? "Payment received. Your balance payment link is not available yet."
              : webCheckout === "PRINT_ONLY"
                ? "Use the QR on your printed invoice."
                : webCheckout === "ADMIN_REQUIRED"
                  ? "Contact your sales representative for an updated payment QR."
                  : webCheckout === "PROCESSING"
                    ? "Payment is being checked. Please try again."
                    : "",
    };
  }
  const data = await paymentRequest(
    `guest/payment-link/${encodeURIComponent(id)}/detail`,
    undefined,
    signal,
  );
  const totalCents = dollars(data.total);
  const paid = data.status === "PAID";
  const expired = !!data.expireDate && Date.parse(data.expireDate) < Date.now();
  const upcoming =
    !!data.effectiveDate && Date.parse(data.effectiveDate) > Date.now();
  return {
    kind,
    id,
    orderId: String(data.bulkOrderId || `PL-${id}`),
    customer:
      data.type === "COUPON"
        ? [data.user?.firstName, data.user?.lastName]
            .filter(Boolean)
            .join(" ") || "Customer"
        : "Suntel Technology",
    phone: data.type === "COUPON" ? data.user?.username : undefined,
    date: data.createdAt || data.tranInitDate,
    dueDate: data.dueDate || undefined,
    expiry: data.expireDate,
    items:
      data.type === "GENERAL"
        ? [
            {
              name: "General Payment",
              quantity: 1,
              amountCents: dollars(data.amount),
            },
          ]
        : (Array.isArray(data.coupons) ? data.coupons : []).map(
            (item: { name: string; qty: number }) => ({
              name: item.name,
              quantity: item.qty,
            }),
          ),
    subtotalCents: dollars(data.amount),
    vatCents: dollars(data.vatFee),
    vatPercent:
      typeof data.vat === "number" &&
      Number.isFinite(data.vat) &&
      data.vat >= 0 &&
      data.vat <= 1
        ? data.vat * 100
        : undefined,
    totalCents,
    paidCents: paid ? totalCents : 0,
    dueCents: paid ? 0 : totalCents,
    balanceCents: paid ? 0 : totalCents,
    canPay:
      data.status === "PENDING" && !expired && !upcoming && totalCents > 0,
    message: paid
      ? "Payment received. Thank you."
      : expired
        ? "This payment link has expired."
        : upcoming
          ? "This payment link is not available yet."
          : "",
  };
}

export async function prepareCheckout(
  invoice: Invoice,
  signal?: AbortSignal,
  operation?: CheckoutOperation,
): Promise<{ checkout: Checkout } | { updated: Invoice; message?: string } | { pending: true }> {
  if (!invoice.canPay && !invoice.retryRequestId && !operation?.retry)
    throw new PaymentError("No payment is currently due.");
  if (invoice.kind === "direct") {
    try {
      if (operation?.retry) {
        const result = await paymentRequest(
          `payment/aba/checkout/direct-sale/${encodeURIComponent(invoice.id)}/retry`,
          operation,
          signal,
        );
        if (result.updated)
          return { updated: await loadInvoice(invoice.id, invoice.kind, signal, operation.attemptId) };
        if (result.pending) return { pending: true };
        return { checkout: result.checkout };
      }
      return {
        checkout: await paymentRequest(
          `payment/aba/checkout/direct-sale/${encodeURIComponent(invoice.id)}`,
          operation || { quoteVersion: invoice.version },
          signal,
        ),
      };
    } catch (error) {
      if (
        error instanceof PaymentError && error.code === "DIRECT_SALE_QR_NOT_CREATED"
      ) {
        return { updated: await loadInvoice(invoice.id, invoice.kind, signal), message: error.message };
      }
      if (
        error instanceof PaymentError &&
        [
          "DIRECT_SALE_STALE_QUOTE",
          "DIRECT_SALE_NO_ACTIVE_PAYMENT",
          "DIRECT_SALE_CHECKOUT_BLOCKED",
          "DIRECT_SALE_CANCELLED",
          "DIRECT_SALE_RETRY_REQUIRED",
          "DIRECT_SALE_PRINT_QR_ONLY",
          "DIRECT_SALE_QR_ADMIN_REQUIRED",
          "DIRECT_SALE_QR_PROCESSING",
        ].includes(error.code)
      ) {
        return { updated: await loadInvoice(invoice.id, invoice.kind, signal) };
      }
      throw error;
    }
  }
  const latest = await loadInvoice(invoice.id, invoice.kind, signal);
  if (!latest.canPay || latest.totalCents !== invoice.totalCents)
    return { updated: latest };
  return {
    checkout: await paymentRequest(
      `payment/aba/checkout/payment-link/rest/${encodeURIComponent(invoice.id)}`,
      undefined,
      signal,
    ),
  };
}

export function checkoutUrls(checkout: Checkout) {
  const safeUrl = (value: string | undefined, app = false) => {
    if (!value) return undefined;
    try {
      const url = new URL(value);
      return url.protocol === "https:" ||
        (app && ["abamobilebank:", "aba:", "abapay:"].includes(url.protocol))
        ? value
        : undefined;
    } catch {
      return undefined;
    }
  };
  const app = safeUrl(checkout.abapay_deeplink, true);
  const fallback = safeUrl(checkout.checkout_qr_url);
  if (checkout.qrImage !== undefined) {
    const expiresAt = Date.parse(checkout.expiresAt || "");
    if (typeof checkout.qrImage !== "string" || !checkout.qrImage.startsWith("data:image/png;base64,iVBORw0KGgo") ||
        !Number.isFinite(expiresAt) || expiresAt <= Date.now() || !app?.startsWith("abamobilebank://")) {
      throw new PaymentError("This payment QR is unavailable. Refresh the invoice and try again.");
    }
    return { app, fallback, qr: { image: checkout.qrImage, expiresAt, compact: checkout.qrImageLayout === "compact" } };
  }
  if (!app && !fallback)
    throw new PaymentError("Checkout is unavailable. Please retry.");
  return { app, fallback };
}
