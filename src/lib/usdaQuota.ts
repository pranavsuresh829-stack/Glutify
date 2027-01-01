import { createHmac } from "node:crypto";
import { isIP } from "node:net";

// Aggregate counters and short-lived keyed network buckets only; no raw IPs or barcodes.
// Keep the same Redis database for Preview and Production if they share a USDA key.
export const SHARED_HOURLY_LIMIT = 300;
export const PREVIEW_HOURLY_LIMIT = 120;
export const CLIENT_MINUTE_LIMIT = 12;
const MINUTE = 60_000;
const HOUR = 3_600_000;
const RESERVE = `
local count = tonumber(redis.call('GET', KEYS[1]) or '0')
if count >= tonumber(ARGV[1]) then return 0 end
if #KEYS == 2 then
  local clientCount = tonumber(redis.call('GET', KEYS[2]) or '0')
  if clientCount >= tonumber(ARGV[2]) then return 0 end
  redis.call('INCR', KEYS[2])
  if clientCount == 0 then redis.call('EXPIRE', KEYS[2], 120) end
end
redis.call('INCR', KEYS[1])
if count == 0 then redis.call('EXPIRE', KEYS[1], 7200) end
return 1
`;

type Reservation = "allowed" | "limited" | "unavailable";
type Config = { url?: string; token?: string; production: boolean };

/** A process-local guard is only a preview safeguard, not a distributed quota. */
export class LocalUsdaBudget {
  private attempts: number[] = [];
  private blockedUntil = 0;
  reserve(now: number, shared: boolean): boolean {
    this.attempts = this.attempts.filter(t => t > now - HOUR);
    if (now < this.blockedUntil || this.attempts.filter(t => t > now - 60_000).length >= 20 ||
      (!shared && this.attempts.length >= PREVIEW_HOURLY_LIMIT)) return false;
    this.attempts.push(now);
    return true;
  }
  pause(now: number) {
    this.blockedUntil = Math.max(this.blockedUntil, now + HOUR);
  }
}

export function quotaConfigured(config: Config): boolean {
  return Boolean(config.url && config.token);
}

export function quotaAvailable(config: Config): boolean {
  if (!config.url && !config.token) return !config.production;
  if (!quotaConfigured(config)) return false;
  try {
    const url = new URL(config.url!);
    return url.protocol === "https:" && url.hostname.endsWith(".upstash.io") &&
      !url.username && !url.password && !url.search && !url.hash && url.pathname === "/" && !url.port;
  } catch { return false; }
}

/** Vercel overwrites the forwarded IP header at ingress. Never trust arbitrary proxy headers locally.
 * Hash a normalized address plus minute using a server-only key. Missing/malformed addresses
 * share one bounded bucket. This is a short-lived pseudonymous network identifier, not a user ID.
 */
export function trustedClientAddress(headers: Headers, onVercel: boolean): string | undefined {
  if (!onVercel) return undefined;
  const raw = headers.get("x-vercel-forwarded-for")?.trim() ?? "";
  if (isIP(raw) === 4) return raw;
  if (isIP(raw) === 6) {
    try { return new URL("http://[" + raw + "]").hostname.toLowerCase(); } catch { /* fallback */ }
  }
  return "unknown";
}

export function clientBucketKey(address: string, token: string, now: number): string {
  const minute = Math.floor(now / MINUTE);
  const digest = createHmac("sha256", token).update("glutify:usda:client:v1:" + minute + ":" + address).digest("hex");
  return "glutify:usda:client:v1:" + minute + ":" + digest;
}

export async function reserveSharedQuota(config: Config, now: number, request = fetch, clientAddress?: string): Promise<Reservation> {
  if (!quotaAvailable(config)) return "unavailable";
  if (!quotaConfigured(config)) return "allowed";
  // Atomic, fixed UTC hour: at most 600 across any rolling 60 minutes,
  // leaving margin below USDA's default upstream limit of 1000/hour.
  const bucket = Math.floor(now / HOUR);
  const globalKey = `glutify:usda:quota:v1:${bucket}`;
  const command = clientAddress === undefined
    ? ["EVAL", RESERVE, "1", globalKey, String(SHARED_HOURLY_LIMIT)]
    : ["EVAL", RESERVE, "2", globalKey, clientBucketKey(clientAddress, config.token!, now), String(SHARED_HOURLY_LIMIT), String(CLIENT_MINUTE_LIMIT)];
  try {
    const response = await request(config.url!, {
      method: "POST",
      headers: { Authorization: `Bearer ${config.token}`, "Content-Type": "application/json" },
      body: JSON.stringify(command),
      signal: AbortSignal.timeout(2000), cache: "no-store", redirect: "error",
    });
    if (!response.ok) return "unavailable";
    const data = await response.json();
    if (data.error) return "unavailable";
    return data.result === 1 ? "allowed" : data.result === 0 ? "limited" : "unavailable";
  } catch { return "unavailable"; }
}
