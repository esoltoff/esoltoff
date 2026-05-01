import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatPrice } from "@/lib/format";

export const dynamic = "force-dynamic";

function statusBadge(status: string) {
  const map: Record<string, string> = {
    paid: "bg-green-100 text-green-800",
    pending: "bg-yellow-100 text-yellow-800",
    failed: "bg-red-100 text-red-800",
  };
  return map[status] ?? "bg-gray-100 text-gray-800";
}

export default async function AdminOrdersPage() {
  const orders = await prisma.order.findMany({
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { items: true } } },
    take: 200,
  });

  const totals = await prisma.order.aggregate({
    where: { status: "paid" },
    _sum: { totalCents: true },
    _count: true,
  });

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-accent">Admin</p>
          <h1 className="font-serif text-3xl text-ink">Orders</h1>
        </div>
        <div className="text-right text-sm text-ink/70">
          <p>
            <strong className="text-ink">{totals._count}</strong> paid orders
          </p>
          <p>
            <strong className="text-ink">{formatPrice(totals._sum.totalCents ?? 0)}</strong>{" "}
            lifetime revenue
          </p>
        </div>
      </div>

      {orders.length === 0 ? (
        <p className="rounded-md border border-sand bg-white p-6 text-ink/60">
          No orders yet. Once customers complete Stripe Checkout, they'll appear here.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-sand bg-white">
          <table className="w-full text-sm">
            <thead className="bg-bone text-left text-xs uppercase tracking-wide text-ink/60">
              <tr>
                <th className="p-3">Date</th>
                <th className="p-3">Order ID</th>
                <th className="p-3">Customer</th>
                <th className="p-3">Items</th>
                <th className="p-3">Total</th>
                <th className="p-3">Status</th>
                <th className="p-3">Notes</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id} className="border-t border-sand">
                  <td className="p-3 text-ink/70">
                    {new Date(o.createdAt).toLocaleDateString()}{" "}
                    <span className="text-xs text-ink/40">
                      {new Date(o.createdAt).toLocaleTimeString()}
                    </span>
                  </td>
                  <td className="p-3 font-mono text-xs">
                    <Link href={`/admin/orders/${o.id}`} className="text-accent hover:underline">
                      {o.id.slice(0, 10)}…
                    </Link>
                  </td>
                  <td className="p-3">
                    {o.customerName ?? "—"}
                    <br />
                    <span className="text-xs text-ink/60">{o.customerEmail}</span>
                  </td>
                  <td className="p-3 text-center">{o._count.items}</td>
                  <td className="p-3">{formatPrice(o.totalCents)}</td>
                  <td className="p-3">
                    <span
                      className={`inline-block rounded-full px-2 py-0.5 text-xs ${statusBadge(o.status)}`}
                    >
                      {o.status}
                    </span>
                  </td>
                  <td className="p-3 text-xs text-ink/60">{o.notes ?? ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
