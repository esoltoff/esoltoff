"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useCart } from "@/context/CartContext";

export default function OrderSuccessPage() {
  const { clear } = useCart();
  useEffect(() => {
    clear();
  }, [clear]);

  return (
    <div className="mx-auto max-w-xl space-y-4 py-16 text-center">
      <p className="text-xs uppercase tracking-[0.3em] text-accent">Thank you</p>
      <h1 className="font-serif text-4xl text-ink">Your order has been received.</h1>
      <p className="text-ink/70">
        A confirmation has been sent to your email. Samples typically ship within 5 business days.
      </p>
      <div className="pt-4">
        <Link href="/" className="rounded-md bg-ink px-4 py-2 text-sm text-bone hover:bg-accent">
          Back to home
        </Link>
      </div>
    </div>
  );
}
