import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { lookupTaxRate } from "./ziptax";

const originalFetch = global.fetch;

describe("lookupTaxRate", () => {
  beforeEach(() => {
    delete process.env.ZIPTAX_API_KEY;
  });

  afterEach(() => {
    global.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it("returns rate=0 when no API key is configured (graceful fallback)", async () => {
    const result = await lookupTaxRate("77024");
    expect(result.rate).toBe(0);
    expect(result.source).toBe("fallback");
  });

  it("calls the ZipTax API and parses a successful response", async () => {
    process.env.ZIPTAX_API_KEY = "test-key";
    const mockJson = vi.fn().mockResolvedValue({
      rCode: 100,
      results: [
        {
          taxSales: 0.0825,
          geoState: "TX",
          geoCity: "HOUSTON",
          geoPostalCode: "77024",
        },
      ],
    });
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: mockJson,
    }) as unknown as typeof fetch;

    const result = await lookupTaxRate("77024");
    expect(result).toEqual({
      rate: 0.0825,
      state: "TX",
      city: "HOUSTON",
      zip: "77024",
      source: "ziptax",
    });
    expect(global.fetch).toHaveBeenCalledOnce();
    const calledUrl = (global.fetch as unknown as { mock: { calls: string[][] } }).mock.calls[0][0];
    expect(calledUrl).toContain("postalcode=77024");
    expect(calledUrl).toContain("key=test-key");
  });

  it("falls back to rate=0 when ZipTax returns a non-success rCode", async () => {
    process.env.ZIPTAX_API_KEY = "test-key";
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: vi.fn().mockResolvedValue({ rCode: 200, results: [] }),
    }) as unknown as typeof fetch;

    const result = await lookupTaxRate("00000");
    expect(result.rate).toBe(0);
    expect(result.source).toBe("fallback");
  });

  it("throws on HTTP errors so callers can handle/log", async () => {
    process.env.ZIPTAX_API_KEY = "test-key";
    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 500,
      json: vi.fn(),
    }) as unknown as typeof fetch;

    await expect(lookupTaxRate("77024")).rejects.toThrow(/ZipTax HTTP 500/);
  });
});
