"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useCart } from "@/context/CartContext";
import { formatPrice } from "@/lib/format";
import { calcShipping, calcTax } from "@/lib/cart-math";

export default function CartPage() {
  const { items, subtotalCents, setQuantity, remove, clear } = useCart();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [zip, setZip] = useState("");
  const [debouncedZip, setDebouncedZip] = useState("");
  const [taxRate, setTaxRate] = useState(0);
  const [taxJurisdiction, setTaxJurisdiction] = useState<string | null>(null);
  const [taxLoading, setTaxLoading] = useState(false);

  // Debounce zip input by 400ms before calling /api/tax.
  useEffect(() => {
    const t = setTimeout(() => setDebouncedZip(zip), 400);
    return () => clearTimeout(t);
  }, [zip]);

  useEffect(() => {
    if (!/^\d{5}(-\d{4})?$/.test(debouncedZip)) {
      setTaxRate(0);
      setTaxJurisdiction(null);
      return;
    }
    let cancelled = false;
    setTaxLoading(true);
    fetch(`/api/tax?zip=${encodeURIComponent(debouncedZip)}`)
      .then((r) => r.json())
      .then((data) => {
        if (cancelled) return;
        if (typeof data.rate === "number") {
          setTaxRate(data.rate);
          setTaxJurisdiction(
            [data.city, data.state].filter(Boolean).join(", ") || null,
          );
        }
      })
      .catch(() => {
        if (!cancelled) {
          setTaxRate(0);
          setTaxJurisdiction(null);
        }
      })
      .finally(() => {
        if (!cancelled) setTaxLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [debouncedZip]);

  const shippingCents = useMemo(() => calcShipping(items), [items]);
  const taxCents = useMemo(() => calcTax(subtotalCents, taxRate), [subtotalCents, taxRate]);
  const totalCents = subtotalCents + shippingCents + taxCents;

  const checkout = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
          zip: /^\d{5}(-\d{4})?$/.test(zip) ? zip : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Checkout failed");
      window.location.href = data.url;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Checkout failed");
      setSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="space-y-4">
        <h1 className="font-serif text-3xl text-ink">Your order</h1>
        <p className="text-ink/70">Your cart is empty.</p>
        <div className="flex gap-3">
          <Link href="/samples" className="rounded-md bg-ink px-4 py-2 text-sm text-bone">
            Browse samples
          </Link>
          <Link
            href="/care"
            className="rounded-md border border-ink px-4 py-2 text-sm text-ink hover:bg-ink hover:text-bone"
          >
            Browse care products
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_360px]">
      <section className="space-y-4">
        <h1 className="font-serif text-3xl text-ink">Your order</h1>
        <ul className="divide-y divide-sand rounded-lg border border-sand bg-white">
          {items.map((line) => (
            <li key={line.productId} className="flex items-center gap-4 p-4">
              <div className="flex-1">
                <p className="font-medium text-ink">{line.name}</p>
                <p className="text-xs text-ink/60">{line.sku}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  aria-label="Decrease quantity"
                  className="h-8 w-8 rounded border border-sand hover:bg-sand"
                  onClick={() => setQuantity(line.productId, line.quantity - 1)}
                >
                  −
                </button>
                <span className="w-6 text-center">{line.quantity}</span>
                <button
                  aria-label="Increase quantity"
                  className="h-8 w-8 rounded border border-sand hover:bg-sand"
                  onClick={() => setQuantity(line.productId, line.quantity + 1)}
                >
                  +
                </button>
              </div>
              <span className="w-24 text-right text-sm text-ink/80">
                {formatPrice(line.unitPriceCents * line.quantity)}
              </span>
              <button
                onClick={() => remove(line.productId)}
                className="text-xs text-ink/50 hover:text-accent"
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
        <button onClick={clear} className="text-xs text-ink/50 hover:text-accent">
          Clear cart
        </button>
      </section>

      <aside className="space-y-4 self-start rounded-lg border border-sand bg-white p-6">
        <div>
          <label className="mb-1 block text-xs uppercase tracking-wide text-ink/60">
            Shipping zip code
          </label>
          <input
            type="text"
            inputMode="numeric"
            placeholder="77024"
            value={zip}
            onChange={(e) => setZip(e.target.value)}
            className="w-full rounded-md border border-sand bg-bone px-3 py-2 text-sm focus:border-accent focus:outline-none"
          />
          <p className="mt-1 text-xs text-ink/50">
            Used to estimate sales tax. Final tax confirmed at checkout.
          </p>
        </div>

        <div className="space-y-1 text-sm">
          <div className="flex justify-between">
            <span>Subtotal</span>
            <span>{formatPrice(subtotalCents)}</span>
          </div>
          <div className="flex justify-between">
            <span>Shipping</span>
            <span>{formatPrice(shippingCents)}</span>
          </div>
          <div className="flex justify-between text-ink/70">
            <span>
              Tax{" "}
              {taxJurisdiction && (
                <span className="text-xs text-ink/50">({taxJurisdiction})</span>
              )}
            </span>
            <span>
              {taxLoading
                ? "…"
                : taxRate > 0
                  ? `${formatPrice(taxCents)} (${(taxRate * 100).toFixed(2)}%)`
                  : "—"}
            </span>
          </div>
          <div className="mt-3 flex justify-between border-t border-sand pt-3 font-medium">
            <span>Total</span>
            <span>{formatPrice(totalCents)}</span>
          </div>
        </div>

        <div className="rounded-md bg-bone p-3 text-xs text-ink/70">
          <strong className="text-ink">Dealer?</strong> Enter your dealer discount code on the
          secure Stripe checkout page on the next step.
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button
          onClick={checkout}
          disabled={submitting}
          className="w-full rounded-md bg-ink px-4 py-3 text-sm text-bone hover:bg-accent disabled:opacity-60"
        >
          {submitting ? "Redirecting…" : "Checkout"}
        </button>
      </aside>
    </div>
  );
}
