import { NextResponse } from "next/server";
import { z } from "zod";
import { stripe } from "@/lib/stripe";
import { prisma } from "@/lib/prisma";
import { lookupTaxRate } from "@/lib/ziptax";
import { calcShipping, calcSubtotal, calcTax } from "@/lib/cart-math";

const Body = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        quantity: z.number().int().min(1).max(50),
      }),
    )
    .min(1),
  // Optional — if provided we re-validate it server-side; never trusted from the client.
  zip: z
    .string()
    .regex(/^\d{5}(-\d{4})?$/)
    .optional(),
});

export async function POST(req: Request) {
  let parsed;
  try {
    parsed = Body.parse(await req.json());
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  // Re-price everything server-side so the client cannot tamper with prices or shipping.
  const products = await prisma.product.findMany({
    where: { id: { in: parsed.items.map((i) => i.productId) }, active: true },
  });
  if (products.length !== parsed.items.length) {
    return NextResponse.json({ error: "One or more items are unavailable" }, { status: 400 });
  }

  const pricedItems = parsed.items.map((i) => {
    const product = products.find((p) => p.id === i.productId)!;
    return {
      product,
      quantity: i.quantity,
      unitPriceCents: product.priceCents,
      shippingCents: product.shippingCents,
    };
  });

  const subtotalCents = calcSubtotal(pricedItems);
  const shippingCents = calcShipping(pricedItems);

  // Look tax up fresh on the server. If the customer hasn't entered a zip yet
  // we'll skip tax here; Stripe's hosted page collects the address regardless,
  // but our final tax must match the shipping address — so we'll defer to the
  // webhook (in a future iteration) for tax-on-delivery accuracy. For now, if
  // a zip is provided, we apply that rate.
  let taxRate = 0;
  let taxJurisdiction: string | undefined;
  if (parsed.zip) {
    try {
      const lookup = await lookupTaxRate(parsed.zip);
      taxRate = lookup.rate;
      taxJurisdiction = [lookup.city, lookup.state].filter(Boolean).join(", ");
    } catch (e) {
      console.warn("Tax lookup failed, proceeding without tax", e);
    }
  }
  const taxCents = calcTax(subtotalCents, taxRate);

  const lineItems: Array<{
    quantity: number;
    price_data: {
      currency: string;
      unit_amount: number;
      product_data: { name: string; description?: string; metadata?: Record<string, string> };
    };
  }> = pricedItems.map(({ product, quantity }) => ({
    quantity,
    price_data: {
      currency: "usd",
      unit_amount: product.priceCents,
      product_data: {
        name: product.name,
        description: product.sku,
        metadata: { productId: product.id, sku: product.sku },
      },
    },
  }));

  if (shippingCents > 0) {
    lineItems.push({
      quantity: 1,
      price_data: {
        currency: "usd",
        unit_amount: shippingCents,
        product_data: {
          name: "Shipping & handling",
          description: `Calculated per-item ($${(
            shippingCents /
            pricedItems.reduce((n, i) => n + i.quantity, 0) /
            100
          ).toFixed(2)} per item)`,
          metadata: { productId: "shipping", sku: "SHIP" },
        },
      },
    });
  }

  if (taxCents > 0) {
    lineItems.push({
      quantity: 1,
      price_data: {
        currency: "usd",
        unit_amount: taxCents,
        product_data: {
          name: `Sales tax${taxJurisdiction ? ` (${taxJurisdiction})` : ""}`,
          description: `${(taxRate * 100).toFixed(3)}% — sourced from ZipTax`,
          metadata: { productId: "tax", sku: "TAX", rate: String(taxRate) },
        },
      },
    });
  }

  // Stripe rejects payment-mode sessions with a $0 grand total. If both subtotal
  // and shipping are zero (shouldn't happen with our seed defaults), bail clearly.
  const grandTotal = subtotalCents + shippingCents + taxCents;
  if (grandTotal === 0) {
    return NextResponse.json(
      { error: "Order total is $0 — please contact us directly." },
      { status: 400 },
    );
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

  try {
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      line_items: lineItems,
      // Lets dealers enter their assigned promotion code on Stripe's hosted checkout page.
      allow_promotion_codes: true,
      shipping_address_collection: { allowed_countries: ["US", "CA"] },
      phone_number_collection: { enabled: true },
      success_url: `${siteUrl}/orders/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${siteUrl}/orders/cancel`,
      metadata: {
        cart: JSON.stringify(
          pricedItems.map(({ product, quantity }) => ({
            productId: product.id,
            sku: product.sku,
            name: product.name,
            quantity,
            unitPriceCents: product.priceCents,
            shippingCents: product.shippingCents,
          })),
        ),
        shippingCents: String(shippingCents),
        taxCents: String(taxCents),
        taxRate: String(taxRate),
        taxJurisdiction: taxJurisdiction ?? "",
        zip: parsed.zip ?? "",
      },
    });

    return NextResponse.json({
      url: session.url,
      id: session.id,
      preview: { subtotalCents, shippingCents, taxCents, totalCents: grandTotal },
    });
  } catch (e) {
    console.error("Stripe checkout creation failed", e);
    return NextResponse.json({ error: "Could not start checkout" }, { status: 500 });
  }
}
