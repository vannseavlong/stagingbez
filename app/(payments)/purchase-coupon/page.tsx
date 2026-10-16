"use client";

import { redirect, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import PaymentInvoice from "@/app/components/payment/PaymentInvoice";

function PurchaseCoupon() {
  const searchParams = useSearchParams();
  const order = searchParams.get("order");
  if (order) {
    // Keep previously shared direct-sale links usable without starting checkout.
    const query = new URLSearchParams(searchParams.toString());
    query.delete("id");
    redirect(`/direct-sale-payment?${query.toString()}`);
  }
  return <PaymentInvoice id={searchParams.get("id") || ""} kind="legacy" />;
}

export default function Page() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <PurchaseCoupon />
    </Suspense>
  );
}
