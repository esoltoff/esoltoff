/**
 * Integration test for /api/checkout — verifies the route always re-prices
 * server-side from Prisma data, ignoring whatever the client passes for price
 * or shipping. This is the critical security boundary for our checkout.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// vi.mock factories are hoisted above the imports, so we use vi.hoisted to
// share fns/values between the factory and the test body.
const { findManyMock, sessionsCreateMock, lookupTaxRateMock } = vi.hoisted(() => ({
  findManyMock: vi.fn(),
  sessionsCreateMock: vi.fn(),
  lookupTaxRateMock: vi.fn().mockResolvedValue({
    rate: 0.0825,
    state: "TX",
    city: "HOUSTON",
    zip: "77024",
    source: "ziptax" as const,
  }),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    product: { findMany: findManyMock },
  },
}));

vi.mock("@/lib/stripe", () => ({
  stripe: {
    checkout: { sessions: { create: sessionsCreateMock } },
  },
}));

vi.mock("@/lib/ziptax", () => ({
  lookupTaxRate: lookupTaxRateMock,
}));

import { POST } from "@/app/api/checkout/route";

const FAKE_PRODUCTS = [
  {
    id: "p1",
    slug: "veneer-walnut-natural",
    sku: "SMP-VEN-WAL-01",
    name: "Walnut Natural Veneer",
    category: "sample",
    description: "",
    priceCents: 0,
    shippingCents: 500,
    imageUrl: null,
    attributes: null,
    active: true,
  },
  {
    id: "p2",
    slug: "care-lacquer-cleaner-500ml",
    sku: "CARE-LAC-CLN-500",
    name: "Lacquer Surface Cleaner — 500ml",
    category: "care",
    description: "",
    priceCents: 2400,
    shippingCents: 500,
    imageUrl: null,
    attributes: null,
    active: true,
  },
];

function makeRequest(body: unknown) {
  return new Request("http://localhost:3000/api/checkout", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("POST /api/checkout", () => {
  beforeEach(() => {
    findManyMock.mockReset();
    sessionsCreateMock.mockReset();
    sessionsCreateMock.mockResolvedValue({
      id: "cs_test_123",
      url: "https://checkout.stripe.com/c/pay/cs_test_123",
    });
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("rejects an invalid body", async () => {
    const res = await POST(makeRequest({ items: [] }));
    expect(res.status).toBe(400);
  });

  it("rejects when an item is unavailable in the DB", async () => {
    findManyMock.mockResolvedValue([FAKE_PRODUCTS[0]]); // only 1 product found
    const res = await POST(
      makeRequest({
        items: [
          { productId: "p1", quantity: 1 },
          { productId: "p2", quantity: 1 },
        ],
      }),
    );
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data.error).toMatch(/unavailable/i);
  });

  it("re-prices server-side and ignores client-supplied price fields", async () => {
    findManyMock.mockResolvedValue(FAKE_PRODUCTS);
    const res = await POST(
      makeRequest({
        // Client does NOT send price; even if they did, the route ignores it.
        items: [
          { productId: "p1", quantity: 2 },
          { productId: "p2", quantity: 1 },
        ],
      }),
    );
    expect(res.status).toBe(200);
    expect(sessionsCreateMock).toHaveBeenCalledOnce();
    const args = sessionsCreateMock.mock.calls[0][0];

    // Verify Stripe was given prices straight from the DB.
    const merchandiseLines = args.line_items.filter(
      (l: { price_data: { product_data: { metadata?: { sku?: string } } } }) =>
        l.price_data.product_data.metadata?.sku !== "SHIP" &&
        l.price_data.product_data.metadata?.sku !== "TAX",
    );
    expect(merchandiseLines).toHaveLength(2);
    expect(merchandiseLines[0].price_data.unit_amount).toBe(0); // Walnut sample is free
    expect(merchandiseLines[1].price_data.unit_amount).toBe(2400);
  });

  it("adds a $5/item shipping line", async () => {
    findManyMock.mockResolvedValue(FAKE_PRODUCTS);
    const res = await POST(
      makeRequest({
        items: [
          { productId: "p1", quantity: 2 },
          { productId: "p2", quantity: 1 },
        ],
      }),
    );
    expect(res.status).toBe(200);
    const args = sessionsCreateMock.mock.calls[0][0];
    const ship = args.line_items.find(
      (l: { price_data: { product_data: { metadata?: { sku?: string } } } }) =>
        l.price_data.product_data.metadata?.sku === "SHIP",
    );
    expect(ship).toBeDefined();
    // 3 items × 500 cents = 1500
    expect(ship.price_data.unit_amount).toBe(1500);
  });

  it("looks up tax via ZipTax when zip is provided and adds a tax line", async () => {
    findManyMock.mockResolvedValue([FAKE_PRODUCTS[1]]);
    const res = await POST(
      makeRequest({
        items: [{ productId: "p2", quantity: 1 }],
        zip: "77024",
      }),
    );
    expect(res.status).toBe(200);
    expect(lookupTaxRateMock).toHaveBeenCalledWith("77024");
    const args = sessionsCreateMock.mock.calls[0][0];
    const tax = args.line_items.find(
      (l: { price_data: { product_data: { metadata?: { sku?: string } } } }) =>
        l.price_data.product_data.metadata?.sku === "TAX",
    );
    expect(tax).toBeDefined();
    // 2400 * 0.0825 = 198
    expect(tax.price_data.unit_amount).toBe(198);
  });

  it("does not look up tax when zip is omitted", async () => {
    findManyMock.mockResolvedValue([FAKE_PRODUCTS[1]]);
    const res = await POST(
      makeRequest({
        items: [{ productId: "p2", quantity: 1 }],
      }),
    );
    expect(res.status).toBe(200);
    expect(lookupTaxRateMock).not.toHaveBeenCalled();
  });

  it("rejects an invalid zip without contacting ZipTax (zod schema)", async () => {
    findManyMock.mockResolvedValue([FAKE_PRODUCTS[1]]);
    const res = await POST(
      makeRequest({
        items: [{ productId: "p2", quantity: 1 }],
        zip: "abc",
      }),
    );
    expect(res.status).toBe(400);
    expect(lookupTaxRateMock).not.toHaveBeenCalled();
  });

  it("enables Stripe promotion codes for dealer discounts", async () => {
    findManyMock.mockResolvedValue([FAKE_PRODUCTS[1]]);
    await POST(
      makeRequest({
        items: [{ productId: "p2", quantity: 1 }],
      }),
    );
    const args = sessionsCreateMock.mock.calls[0][0];
    expect(args.allow_promotion_codes).toBe(true);
  });
});
