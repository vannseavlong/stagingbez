"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import PaymentInvoice from "@/app/components/payment/PaymentInvoice";

function DirectSalePayment() {
  const searchParams = useSearchParams();
  return <PaymentInvoice id={searchParams.get("order") || ""} kind="direct" />;
}

export default function Page() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <DirectSalePayment />
    </Suspense>
  );
}
