// Thin wrapper around the Zip-Tax (zip-tax.com) v40 API.
// Docs: https://docs.zip-tax.com/

export type TaxLookupResult = {
  rate: number; // e.g. 0.0825
  state?: string;
  city?: string;
  zip: string;
  source: "ziptax" | "fallback";
};

const ENDPOINT = "https://api.zip-tax.com/request/v40";

export async function lookupTaxRate(zip: string): Promise<TaxLookupResult> {
  const apiKey = process.env.ZIPTAX_API_KEY;
  const cleanZip = zip.trim().slice(0, 10);
  if (!apiKey) {
    // No key configured — return zero so callers can fall back gracefully.
    return { rate: 0, zip: cleanZip, source: "fallback" };
  }

  const url = `${ENDPOINT}?key=${encodeURIComponent(apiKey)}&postalcode=${encodeURIComponent(cleanZip)}`;
  const res = await fetch(url, {
    // Cache for 24h — tax rates change infrequently.
    next: { revalidate: 60 * 60 * 24 },
  });
  if (!res.ok) {
    throw new Error(`ZipTax HTTP ${res.status}`);
  }

  const data = (await res.json()) as {
    rCode?: number;
    results?: Array<{
      taxSales?: number;
      geoState?: string;
      geoCity?: string;
      geoPostalCode?: string;
    }>;
  };

  const first = data.results?.[0];
  if (data.rCode !== 100 || !first || typeof first.taxSales !== "number") {
    return { rate: 0, zip: cleanZip, source: "fallback" };
  }

  return {
    rate: first.taxSales, // Zip-Tax returns this as a decimal (e.g. 0.0825)
    state: first.geoState,
    city: first.geoCity,
    zip: first.geoPostalCode ?? cleanZip,
    source: "ziptax",
  };
}
