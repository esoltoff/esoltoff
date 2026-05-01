"use client";

import Link from "next/link";
import { useCart } from "@/context/CartContext";

export function Nav() {
  const { itemCount } = useCart();
  return (
    <header className="border-b border-sand bg-bone">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
        <Link href="/" className="font-serif text-xl tracking-wide text-ink">
          EGGERSMANN
          <span className="ml-2 text-xs uppercase tracking-[0.3em] text-accent">Order Portal</span>
        </Link>
        <nav className="flex items-center gap-6 text-sm">
          <Link href="/samples" className="hover:text-accent">
            Samples
          </Link>
          <Link href="/care" className="hover:text-accent">
            Care Products
          </Link>
          <Link
            href="/cart"
            className="rounded-full border border-ink px-4 py-1.5 hover:bg-ink hover:text-bone"
          >
            Cart {itemCount > 0 ? `(${itemCount})` : ""}
          </Link>
        </nav>
      </div>
    </header>
  );
}
