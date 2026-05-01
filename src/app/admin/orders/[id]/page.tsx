import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { formatPrice } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const order = await prisma.order.findUnique({
    where: { id },
    include: { items: true },
  });
  if (!order) notFound();

  const shipping: Record<string, string | null> | null = order.shippingJson
    ? JSON.parse(order.shippingJson)
    : null;

  return (
    <div className="space-y-6">
      <Link href="/admin" className="text-sm text-accent hover:underline">
        ← All orders
      </Link>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <section className="space-y-4">
          <header>
            <p className="text-xs uppercase tracking-[0.3em] text-accent">
              Order {order.id.slice(0, 10)}
            </p>
            <h1 className="font-serif text-3xl text-ink">
              {formatPrice(order.totalCents)} — {order.status}
            </h1>
            <p className="text-sm text-ink/60">
              Placed {new Date(order.createdAt).toLocaleString()}
            </p>
          </header>

          <div className="rounded-lg border border-sand bg-white">
            <table className="w-full text-sm">
              <thead className="bg-bone text-left text-xs uppercase tracking-wide text-ink/60">
                <tr>
                  <th className="p-3">Item</th>
                  <th className="p-3">SKU</th>
                  <th className="p-3 text-center">Qty</th>
                  <th className="p-3 text-right">Unit</th>
                  <th className="p-3 text-right">Line total</th>
                </tr>
              </thead>
              <tbody>
                {order.items.map((i) => (
                  <tr key={i.id} className="border-t border-sand">
                    <td className="p-3">{i.nameSnapshot}</td>
                    <td className="p-3 font-mono text-xs text-ink/60">{i.skuSnapshot}</td>
                    <td className="p-3 text-center">{i.quantity}</td>
                    <td className="p-3 text-right">{formatPrice(i.unitPriceCents)}</td>
                    <td className="p-3 text-right">
                      {formatPrice(i.unitPriceCents * i.quantity)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="border-t border-sand">
                <tr>
                  <td colSpan={4} className="p-3 text-right text-ink/70">
                    Subtotal
                  </td>
                  <td className="p-3 text-right">{formatPrice(order.subtotalCents)}</td>
                </tr>
                <tr>
                  <td colSpan={4} className="p-3 text-right text-ink/70">
                    Shipping
                  </td>
                  <td className="p-3 text-right">{formatPrice(order.shippingCents)}</td>
                </tr>
                <tr>
                  <td colSpan={4} className="p-3 text-right text-ink/70">
                    Tax
                  </td>
                  <td className="p-3 text-right">{formatPrice(order.taxCents)}</td>
                </tr>
                <tr>
                  <td colSpan={4} className="p-3 text-right font-medium">
                    Total charged
                  </td>
                  <td className="p-3 text-right font-medium">
                    {formatPrice(order.totalCents)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </section>

        <aside className="space-y-4">
          <div className="rounded-lg border border-sand bg-white p-4">
            <h2 className="mb-2 text-sm font-medium text-ink">Customer</h2>
            <p className="text-sm">{order.customerName ?? "—"}</p>
            <p className="text-sm text-ink/70">
              <a className="hover:underline" href={`mailto:${order.customerEmail}`}>
                {order.customerEmail}
              </a>
            </p>
          </div>

          <div className="rounded-lg border border-sand bg-white p-4">
            <h2 className="mb-2 text-sm font-medium text-ink">Ship to</h2>
            {shipping ? (
              <address className="not-italic text-sm text-ink/80">
                {shipping.name && (
                  <>
                    {shipping.name}
                    <br />
                  </>
                )}
                {shipping.line1}
                <br />
                {shipping.line2 && (
                  <>
                    {shipping.line2}
                    <br />
                  </>
                )}
                {shipping.city}, {shipping.state} {shipping.postal_code}
                <br />
                {shipping.country}
              </address>
            ) : (
              <p className="text-sm text-ink/60">No shipping address recorded.</p>
            )}
          </div>

          <div className="rounded-lg border border-sand bg-white p-4 text-xs">
            <h2 className="mb-2 text-sm font-medium text-ink">Stripe</h2>
            <p className="font-mono text-ink/70">
              Session: {order.stripeSessionId.slice(0, 24)}…
            </p>
            {order.stripePaymentId && (
              <p className="font-mono text-ink/70">
                Payment: {order.stripePaymentId.slice(0, 24)}…
              </p>
            )}
            {order.notes && <p className="mt-2 text-ink/70">Notes: {order.notes}</p>}
          </div>
        </aside>
      </div>
    </div>
  );
}
