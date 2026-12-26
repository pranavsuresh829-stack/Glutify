// Only aggregate counters are sent to Redis. No barcode, IP or user identifiers.
// Keep the same Redis database for Preview and Production if they share a USDA key.
export const SHARED_HOURLY_LIMIT = 300;
export const PREVIEW_HOURLY_LIMIT = 120;
const HOUR = 3_600_000;
const RESERVE = `
local count = tonumber(redis.call('GET', KEYS[1]) or '0')
if count >= tonumber(ARGV[1]) then return 0 end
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

export async function reserveSharedQuota(config: Config, now: number, request = fetch): Promise<Reservation> {
  if (!quotaAvailable(config)) return "unavailable";
  if (!quotaConfigured(config)) return "allowed";
  // Atomic, fixed UTC hour: at most 600 across any rolling 60 minutes,
  // leaving margin below USDA's default upstream limit of 1000/hour.
  const bucket = Math.floor(now / HOUR);
  try {
    const response = await request(config.url!, {
      method: "POST",
      headers: { Authorization: `Bearer ${config.token}`, "Content-Type": "application/json" },
      body: JSON.stringify(["EVAL", RESERVE, "1", `glutify:usda:quota:v1:${bucket}`, String(SHARED_HOURLY_LIMIT)]),
      signal: AbortSignal.timeout(2000), cache: "no-store", redirect: "error",
    });
    if (!response.ok) return "unavailable";
    const data = await response.json();
    if (data.error) return "unavailable";
    return data.result === 1 ? "allowed" : data.result === 0 ? "limited" : "unavailable";
  } catch { return "unavailable"; }
}
