import { canonicalGtin, interpretUsdaSearch } from "../../../lib/usda";

export const dynamic = "force-dynamic";
export const maxDuration = 15;

// Best-effort per-instance burst guard. Shared quota/rate limiting must be
// configured before enabling the production key; no IP or user data stored.
let windowStart = 0;
let attempts = 0;
function withinBudget() {
  const now = Date.now();
  if (now - windowStart >= 60_000) { windowStart = now; attempts = 0; }
  return ++attempts <= 20;
}

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const code = params.get("barcode");
  const gtin = canonicalGtin(code);
  if (!code || !gtin || [...params.keys()].length !== 1) {
    return Response.json({ status: "invalid" }, { status: 400 });
  }
  const key = process.env.USDA_FDC_API_KEY?.trim();
  if (!key) return Response.json({ status: "unavailable" }, { status: 503 });
  if (!withinBudget()) return Response.json({ status: "unavailable" }, { status: 429, headers: { "Retry-After": "60" } });
  try {
    const url = new URL("https://api.nal.usda.gov/fdc/v1/foods/search");
    url.searchParams.set("api_key", key);
    // USDA permits text search by GTIN, but the API is fuzzy. Exact checksum-validated matching
    // happens after the search; no unrelated item can qualify.
    const response = await fetch(url, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query: code, dataType: ["Branded"], pageSize: 25 }),
      signal: AbortSignal.timeout(6500), cache: "no-store",
    });
    if (!response.ok) return Response.json({ status: "unavailable" }, { status: 503 });
    const data: unknown = await response.json();
    if (!data || typeof data !== "object" || !("foods" in data) || !Array.isArray(data.foods)) {
      return Response.json({ status: "unavailable" }, { status: 503 });
    }
    const result = interpretUsdaSearch(data, code);
    return Response.json(result ? { status: "found", result } : { status: "not-found" }, {
      headers: { "Cache-Control": result ? "public, s-maxage=3600, stale-while-revalidate=300" : "public, s-maxage=300" },
    });
  } catch {
    // Never log the outbound URL (contains the key), nor user lookup details.
    console.error("USDA product service unavailable");
    return Response.json({ status: "unavailable" }, { status: 503 });
  }
}
