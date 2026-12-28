import { boundedResponseText } from "../../../lib/boundedResponse";
import { canonicalGtin, interpretUsdaSearch } from "../../../lib/usda";
import { LocalUsdaBudget, quotaAvailable, quotaConfigured, reserveSharedQuota, trustedClientAddress } from "../../../lib/usdaQuota";
import { reportOperationalEvent } from "../../../lib/monitoring";
import type { CheckResult } from "../../../lib/types";

export const dynamic = "force-dynamic";
export const maxDuration = 15;

type Outcome = { status: "found"; result: CheckResult } | { status: "not-found" } | { status: "unavailable" | "busy"; http: 503 | 429 };
type Cacheable = Extract<Outcome, { status: "found" | "not-found" }>;
const budget = new LocalUsdaBudget();
const cache = new Map<string, { value: Cacheable; until: number }>();
const pending = new Map<string, Promise<Outcome>>();
const MAX_CACHE = 256;
const MAX_CONCURRENT = 4;
const unavailable: Outcome = { status: "unavailable", http: 503 };
const busy: Outcome = { status: "busy", http: 429 };

function reply(value: Outcome) {
  if ("http" in value) {
    reportOperationalEvent(value.status === "busy" ? "usda_rate_limited" : "usda_unavailable");
    return Response.json({ status: value.status }, {
    status: value.http, headers: { "Cache-Control": "no-store", ...(value.http === 429 ? { "Retry-After": "60" } : {}) },
    });
  }
  const ttl = value.status === "found" ? 3600 : 300;
  return Response.json(value, { headers: { "Cache-Control": "public, max-age=0", "CDN-Cache-Control": `public, s-maxage=${ttl}` } });
}

async function fetchProduct(code: string, key: string, config: Parameters<typeof reserveSharedQuota>[0], clientAddress?: string): Promise<Outcome> {
  if (!budget.reserve(Date.now(), quotaConfigured(config))) return busy;
  const reservation = await reserveSharedQuota(config, Date.now(), fetch, clientAddress);
  if (reservation !== "allowed") return reservation === "limited" ? busy : unavailable;
  try {
    const url = new URL("https://api.nal.usda.gov/fdc/v1/foods/search");
    url.searchParams.set("api_key", key);
    const response = await fetch(url, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query: code, dataType: ["Branded"], pageSize: 25 }),
      signal: AbortSignal.timeout(6500), cache: "no-store", redirect: "error",
    });
    const remaining = response.headers.get("x-ratelimit-remaining");
    if (response.status === 429 || (remaining !== null && /^\d+$/.test(remaining) && Number(remaining) <= 100)) budget.pause(Date.now());
    if (!response.ok) return response.status === 429 ? busy : unavailable;
    const data: unknown = JSON.parse(await boundedResponseText(response, 2_000_000));
    if (!data || typeof data !== "object" || !("foods" in data) || !Array.isArray(data.foods)) return unavailable;
    const result = interpretUsdaSearch(data, code);
    const value: Cacheable = result ? { status: "found", result } : { status: "not-found" };
    // Bounded per-instance cache and identical in-flight requests avoid needless USDA calls.
    for (const [k, entry] of cache) if (entry.until <= Date.now()) cache.delete(k);
    if (cache.size >= MAX_CACHE) cache.delete(cache.keys().next().value!);
    cache.set(code, { value, until: Date.now() + (result ? 3600_000 : 300_000) });
    return value;
  } catch {
    // Never log URLs, keys or user lookup details.
    return unavailable;
  }
}

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const code = params.get("barcode");
  if (!code || !canonicalGtin(code) || [...params.keys()].length !== 1) {
    return Response.json({ status: "invalid" }, { status: 400, headers: { "Cache-Control": "no-store" } });
  }
  const key = process.env.USDA_FDC_API_KEY?.trim();
  const config = {
    url: process.env.UPSTASH_REDIS_REST_URL?.trim(),
    token: process.env.UPSTASH_REDIS_REST_TOKEN?.trim(),
    production: process.env.VERCEL_ENV === "production" ||
      (process.env.NODE_ENV === "production" && process.env.VERCEL_ENV !== "preview"),
  };
  // Production never contacts USDA without an atomic, shared quota reservation.
  if (!key || !quotaAvailable(config)) return reply(unavailable);
  const cached = cache.get(code);
  if (cached && cached.until > Date.now()) return reply(cached.value);
  const existing = pending.get(code);
  if (existing) return reply(await existing);
  if (pending.size >= MAX_CONCURRENT) return reply(busy);
  const attempt = fetchProduct(code, key, config, trustedClientAddress(request.headers, process.env.VERCEL === "1"));
  pending.set(code, attempt);
  try { return reply(await attempt); }
  finally { pending.delete(code); }
}
