import { NextResponse } from "next/server";
import { z } from "zod";
import { stripe } from "@/lib/stripe";
import { prisma } from "@/lib/prisma";

const Body = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        quantity: z.number().int().min(1).max(50),
      }),
    )
    .min(1),
});

export async function POST(req: Request) {
  let parsed;
  try {
    parsed = Body.parse(await req.json());
  } catch (e) {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  // Always look up product info server-side so price can't be tampered with on the client.
  const products = await prisma.product.findMany({
    where: { id: { in: parsed.items.map((i) => i.productId) }, active: true },
  });
  if (products.length !== parsed.items.length) {
    return NextResponse.json({ error: "One or more items are unavailable" }, { status: 400 });
  }

  const lineItems = parsed.items.map((i) => {
    const product = products.find((p) => p.id === i.productId)!;
    return {
      quantity: i.quantity,
      price_data: {
        currency: "usd",
        unit_amount: product.priceCents,
        product_data: {
          name: product.name,
          description: product.sku,
          metadata: { productId: product.id, sku: product.sku },
        },
      },
    };
  });

  // Stripe rejects line items with $0 in payment-mode sessions, so if the cart total is zero
  // (e.g. only free samples) we still need to charge something or skip Stripe entirely. We
  // require at least one paid item or attach a $0.50 nominal "shipping & handling" line.
  const subtotal = products.reduce((sum, p) => {
    const qty = parsed.items.find((i) => i.productId === p.id)?.quantity ?? 0;
    return sum + p.priceCents * qty;
  }, 0);

  if (subtotal === 0) {
    lineItems.push({
      quantity: 1,
      price_data: {
        currency: "usd",
        unit_amount: 500,
        product_data: {
          name: "Sample shipping & handling",
          description: "Flat-rate shipping for sample orders",
          metadata: { productId: "shipping", sku: "SHIP-FLAT" },
        },
      },
    });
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
          parsed.items.map((i) => {
            const product = products.find((p) => p.id === i.productId)!;
            return {
              productId: product.id,
              sku: product.sku,
              name: product.name,
              quantity: i.quantity,
              unitPriceCents: product.priceCents,
            };
          }),
        ),
      },
    });

    return NextResponse.json({ url: session.url, id: session.id });
  } catch (e) {
    console.error("Stripe checkout creation failed", e);
    return NextResponse.json({ error: "Could not start checkout" }, { status: 500 });
  }
}
