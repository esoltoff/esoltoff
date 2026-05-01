import { prisma } from "@/lib/prisma";
import { ProductCard } from "@/components/ProductCard";
import { parseAttributes } from "@/lib/format";
import type { ProductLite } from "@/types";

export const dynamic = "force-dynamic";

export default async function SamplesPage() {
  const products = await prisma.product.findMany({
    where: { category: "sample", active: true },
    orderBy: [{ collection: "asc" }, { name: "asc" }],
  });

  const items: ProductLite[] = products.map((p) => ({
    id: p.id,
    slug: p.slug,
    sku: p.sku,
    name: p.name,
    category: p.category,
    collection: p.collection,
    description: p.description,
    priceCents: p.priceCents,
    shippingCents: p.shippingCents,
    imageUrl: p.imageUrl,
    attributes: parseAttributes(p.attributes),
  }));

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <p className="text-xs uppercase tracking-[0.3em] text-accent">Material Samples</p>
        <h1 className="font-serif text-3xl text-ink">Order samples</h1>
        <p className="max-w-2xl text-ink/70">
          Request 4&quot; x 4&quot; samples of our veneers, lacquers, stones, and metal finishes.
          Samples are shipped within 5 business days.
        </p>
      </header>
      {items.length === 0 ? (
        <p className="text-ink/60">
          No samples loaded yet. Run <code>npm run db:seed</code> to load the placeholder catalog.
        </p>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
