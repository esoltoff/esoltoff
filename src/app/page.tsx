import Link from "next/link";

export default function Home() {
  return (
    <div className="grid gap-12">
      <section className="grid gap-6 py-12 sm:grid-cols-2 sm:items-center">
        <div className="space-y-4">
          <p className="text-xs uppercase tracking-[0.3em] text-accent">Order Portal</p>
          <h1 className="font-serif text-4xl leading-tight text-ink sm:text-5xl">
            Order samples and care products from Eggersmann USA.
          </h1>
          <p className="text-ink/70">
            Browse material samples — veneers, lacquers, stones, and metals — and order our
            cleaning and care products to keep finished surfaces looking their best.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/samples"
              className="rounded-md bg-ink px-5 py-2.5 text-sm text-bone hover:bg-accent"
            >
              Browse samples
            </Link>
            <Link
              href="/care"
              className="rounded-md border border-ink px-5 py-2.5 text-sm text-ink hover:bg-ink hover:text-bone"
            >
              Cleaning & care
            </Link>
          </div>
        </div>
        <div className="aspect-[4/3] rounded-lg bg-sand/60" />
      </section>

      <section className="rounded-lg border border-sand bg-white p-6 text-sm text-ink/70">
        <p>
          <strong className="text-ink">Eggersmann dealer?</strong> Use your dealer discount code at
          checkout to receive your contracted pricing on samples and care products.
        </p>
      </section>
    </div>
  );
}
