import Link from "next/link";

export default function OrderCancelPage() {
  return (
    <div className="mx-auto max-w-xl space-y-4 py-16 text-center">
      <h1 className="font-serif text-3xl text-ink">Checkout canceled</h1>
      <p className="text-ink/70">No charge was made. Your cart has been preserved.</p>
      <div className="pt-4">
        <Link
          href="/cart"
          className="rounded-md bg-ink px-4 py-2 text-sm text-bone hover:bg-accent"
        >
          Return to cart
        </Link>
      </div>
    </div>
  );
}
