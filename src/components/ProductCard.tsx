"use client";

import Image from "next/image";
import { useState } from "react";
import { useCart } from "@/context/CartContext";
import { formatPrice } from "@/lib/format";
import type { ProductLite } from "@/types";

export function ProductCard({ product }: { product: ProductLite }) {
  const { add } = useCart();
  const [added, setAdded] = useState(false);

  const onAdd = () => {
    add({
      productId: product.id,
      slug: product.slug,
      sku: product.sku,
      name: product.name,
      unitPriceCents: product.priceCents,
      shippingCents: product.shippingCents,
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
  };

  const attrEntries = Object.entries(product.attributes);

  return (
    <article className="flex flex-col overflow-hidden rounded-lg border border-sand bg-white transition hover:shadow-md">
      <div className="relative aspect-square w-full bg-sand/40">
        {product.imageUrl ? (
          <Image
            src={product.imageUrl}
            alt={product.name}
            fill
            sizes="(min-width: 1024px) 320px, (min-width: 640px) 50vw, 100vw"
            className="object-cover"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-xs uppercase tracking-widest text-ink/40">
            {product.collection ?? product.category}
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-serif text-lg leading-tight text-ink">{product.name}</h3>
          <span className="whitespace-nowrap text-sm text-ink/70">
            {formatPrice(product.priceCents)}
          </span>
        </div>
        <p className="text-sm text-ink/70">{product.description}</p>
        {attrEntries.length > 0 && (
          <dl className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-ink/60">
            {attrEntries.map(([k, v]) => (
              <div key={k}>
                <dt className="inline uppercase tracking-wide">{k}: </dt>
                <dd className="inline">{String(v)}</dd>
              </div>
            ))}
          </dl>
        )}
        <button
          onClick={onAdd}
          className="mt-auto rounded-md bg-ink px-3 py-2 text-sm text-bone transition hover:bg-accent"
        >
          {added ? "Added ✓" : "Add to order"}
        </button>
      </div>
    </article>
  );
}
