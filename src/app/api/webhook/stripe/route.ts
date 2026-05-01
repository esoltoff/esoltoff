import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { stripe } from "@/lib/stripe";
import { prisma } from "@/lib/prisma";
import { sendOrderNotification } from "@/lib/email";

// Stripe requires the raw body to verify signatures.
export const runtime = "nodejs";

type CartLineSnapshot = {
  productId: string;
  sku: string;
  name: string;
  quantity: number;
  unitPriceCents: number;
  shippingCents?: number;
};

export async function POST(req: Request) {
  const signature = req.headers.get("stripe-signature");
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!signature || !secret) {
    return NextResponse.json({ error: "Webhook not configured" }, { status: 400 });
  }

  const rawBody = await req.text();

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, signature, secret);
  } catch (err) {
    console.error("Stripe signature verification failed", err);
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    try {
      await persistOrder(session);
    } catch (e) {
      console.error("Failed to persist order", e);
      // Return 500 so Stripe retries.
      return NextResponse.json({ error: "Persist failed" }, { status: 500 });
    }
  }

  return NextResponse.json({ received: true });
}

async function persistOrder(session: Stripe.Checkout.Session) {
  // Idempotency — if we've already recorded this session, do nothing.
  const existing = await prisma.order.findUnique({ where: { stripeSessionId: session.id } });
  if (existing) return;

  const cartRaw = session.metadata?.cart;
  let cart: CartLineSnapshot[] = [];
  if (cartRaw) {
    try {
      cart = JSON.parse(cartRaw);
    } catch {
      cart = [];
    }
  }

  const subtotal = cart.reduce((n, l) => n + l.unitPriceCents * l.quantity, 0);
  const shippingCents = Number(session.metadata?.shippingCents ?? 0);
  const taxCents = Number(session.metadata?.taxCents ?? 0);
  const total = session.amount_total ?? subtotal + shippingCents + taxCents;
  const customerEmail =
    session.customer_details?.email ?? session.customer_email ?? "unknown@example.com";
  const customerName = session.customer_details?.name ?? null;
  const shipping = session.shipping_details
    ? {
        name: session.shipping_details.name,
        line1: session.shipping_details.address?.line1,
        line2: session.shipping_details.address?.line2,
        city: session.shipping_details.address?.city,
        state: session.shipping_details.address?.state,
        postal_code: session.shipping_details.address?.postal_code,
        country: session.shipping_details.address?.country,
      }
    : null;

  // Pull the promotion code (if any) for the dealer-discount audit trail.
  let promoCode: string | null = null;
  try {
    const expanded = await stripe.checkout.sessions.retrieve(session.id, {
      expand: ["total_details.breakdown.discounts.discount.promotion_code"],
    });
    const discount = expanded.total_details?.breakdown?.discounts?.[0]?.discount;
    const pc = discount?.promotion_code;
    if (pc && typeof pc !== "string") promoCode = pc.code;
  } catch (e) {
    console.warn("Could not expand promotion_code on session", e);
  }

  const order = await prisma.order.create({
    data: {
      stripeSessionId: session.id,
      stripePaymentId:
        typeof session.payment_intent === "string" ? session.payment_intent : null,
      status: session.payment_status === "paid" ? "paid" : "pending",
      customerEmail,
      customerName,
      shippingJson: shipping ? JSON.stringify(shipping) : null,
      subtotalCents: subtotal,
      shippingCents,
      taxCents,
      totalCents: total,
      currency: session.currency ?? "usd",
      notes: promoCode ? `dealer_code=${promoCode}` : null,
      items: {
        create: cart
          .filter((l) => l.productId !== "shipping" && l.productId !== "tax")
          .map((l) => ({
            productId: l.productId,
            nameSnapshot: l.name,
            skuSnapshot: l.sku,
            unitPriceCents: l.unitPriceCents,
            quantity: l.quantity,
          })),
      },
    },
  });

  await sendOrderNotification({
    orderId: order.id,
    customerEmail,
    customerName,
    shipping: shipping as Record<string, unknown> | null,
    items: cart.map((l) => ({
      name: l.name,
      sku: l.sku,
      quantity: l.quantity,
      unitPriceCents: l.unitPriceCents,
    })),
    subtotalCents: subtotal,
    totalCents: total,
    currency: session.currency ?? "usd",
    promoCode,
  });
}
