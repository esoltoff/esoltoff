import { describe, expect, it } from "vitest";
import { formatPrice, parseAttributes } from "./format";

describe("formatPrice", () => {
  it("returns 'Free' for zero", () => {
    expect(formatPrice(0)).toBe("Free");
  });
  it("formats USD", () => {
    expect(formatPrice(2400)).toBe("$24.00");
    expect(formatPrice(99)).toBe("$0.99");
    expect(formatPrice(123456)).toBe("$1,234.56");
  });
});

describe("parseAttributes", () => {
  it("returns {} for null/undefined", () => {
    expect(parseAttributes(null)).toEqual({});
    expect(parseAttributes(undefined)).toEqual({});
  });
  it("parses valid JSON", () => {
    expect(parseAttributes('{"color":"Walnut","size":"4x4"}')).toEqual({
      color: "Walnut",
      size: "4x4",
    });
  });
  it("returns {} for malformed JSON instead of throwing", () => {
    expect(parseAttributes("not json")).toEqual({});
  });
});
