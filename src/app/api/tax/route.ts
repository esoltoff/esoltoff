import { NextResponse } from "next/server";
import { lookupTaxRate } from "@/lib/ziptax";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const zip = searchParams.get("zip") ?? "";
  if (!/^\d{5}(-\d{4})?$/.test(zip)) {
    return NextResponse.json({ error: "Invalid US zip code" }, { status: 400 });
  }
  try {
    const result = await lookupTaxRate(zip);
    return NextResponse.json(result);
  } catch (e) {
    console.error("Tax lookup failed", e);
    return NextResponse.json({ error: "Tax lookup failed" }, { status: 502 });
  }
}
