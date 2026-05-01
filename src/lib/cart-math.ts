// Pure pricing helpers — no I/O, no Stripe/Prisma. All amounts are in cents.

export type PricedItem = {
  unitPriceCents: number;
  shippingCents: number;
  quantity: number;
};

export function calcSubtotal(items: ReadonlyArray<PricedItem>): number {
  return items.reduce((n, i) => n + i.unitPriceCents * i.quantity, 0);
}

export function calcShipping(items: ReadonlyArray<PricedItem>): number {
  return items.reduce((n, i) => n + i.shippingCents * i.quantity, 0);
}

// Tax is applied to the merchandise subtotal only — most US jurisdictions don't
// tax shipping when it's separately stated. Adjust here if your jurisdictions differ.
export function calcTax(subtotalCents: number, taxRate: number): number {
  if (taxRate <= 0) return 0;
  return Math.round(subtotalCents * taxRate);
}

export function calcTotal(args: {
  items: ReadonlyArray<PricedItem>;
  taxRate: number;
}): {
  subtotalCents: number;
  shippingCents: number;
  taxCents: number;
  totalCents: number;
} {
  const subtotalCents = calcSubtotal(args.items);
  const shippingCents = calcShipping(args.items);
  const taxCents = calcTax(subtotalCents, args.taxRate);
  return {
    subtotalCents,
    shippingCents,
    taxCents,
    totalCents: subtotalCents + shippingCents + taxCents,
  };
}
