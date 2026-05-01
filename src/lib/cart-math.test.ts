import { describe, expect, it } from "vitest";
import { calcShipping, calcSubtotal, calcTax, calcTotal } from "./cart-math";

const items = [
  { unitPriceCents: 0, shippingCents: 500, quantity: 3 }, // 3 free samples
  { unitPriceCents: 2400, shippingCents: 500, quantity: 2 }, // 2 cleaners
];

describe("cart-math", () => {
  describe("calcSubtotal", () => {
    it("returns 0 for an empty cart", () => {
      expect(calcSubtotal([])).toBe(0);
    });
    it("multiplies unit price by quantity", () => {
      expect(calcSubtotal(items)).toBe(0 * 3 + 2400 * 2);
    });
  });

  describe("calcShipping", () => {
    it("sums shipping per item × quantity (per-item rate)", () => {
      // 3 samples + 2 cleaners = 5 items × $5 = $25.00
      expect(calcShipping(items)).toBe(500 * 5);
    });
    it("returns 0 for an empty cart", () => {
      expect(calcShipping([])).toBe(0);
    });
  });

  describe("calcTax", () => {
    it("returns 0 when rate is 0", () => {
      expect(calcTax(10000, 0)).toBe(0);
    });
    it("rounds to nearest cent", () => {
      // 4800 * 0.0825 = 396 exactly
      expect(calcTax(4800, 0.0825)).toBe(396);
      // 1234 * 0.0825 = 101.805 → rounds to 102
      expect(calcTax(1234, 0.0825)).toBe(102);
    });
    it("does not tax shipping (only the merchandise subtotal)", () => {
      // Caller passes only the subtotal, not subtotal+shipping.
      const subtotal = 5000;
      const taxRate = 0.08;
      expect(calcTax(subtotal, taxRate)).toBe(400);
    });
  });

  describe("calcTotal", () => {
    it("returns subtotal + shipping + tax", () => {
      const result = calcTotal({ items, taxRate: 0.0825 });
      expect(result.subtotalCents).toBe(4800);
      expect(result.shippingCents).toBe(2500);
      expect(result.taxCents).toBe(396);
      expect(result.totalCents).toBe(4800 + 2500 + 396);
    });
    it("handles a free-samples-only cart with no tax", () => {
      const onlyFree = [{ unitPriceCents: 0, shippingCents: 500, quantity: 4 }];
      const result = calcTotal({ items: onlyFree, taxRate: 0 });
      expect(result.subtotalCents).toBe(0);
      expect(result.shippingCents).toBe(2000);
      expect(result.taxCents).toBe(0);
      expect(result.totalCents).toBe(2000);
    });
  });
});
