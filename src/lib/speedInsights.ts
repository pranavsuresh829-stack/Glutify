import type { BeforeSendMiddleware } from "@vercel/speed-insights";

type VitalEvent = Parameters<BeforeSendMiddleware>[0];

export const SPEED_SAMPLE_RATE = 0.25;

// Only known, public routes; never derive route labels from query parameters.
export function performanceRoute(pathname: string | null): "/" | "/about" | null {
  if (pathname === "/") return "/";
  if (pathname === "/about" || pathname === "/about/") return "/about";
  return null;
}

export function performanceAllowed(signals: { doNotTrack?: string | null; globalPrivacyControl?: boolean }): boolean {
  return signals.doNotTrack !== "1" && signals.doNotTrack !== "yes" && !signals.globalPrivacyControl;
}

export function scrubPerformanceEvent(event: VitalEvent, origin: string): VitalEvent | null {
  if (event.type !== "vital") return null;
  try {
    const url = new URL(event.url);
    if (!["http:", "https:"].includes(url.protocol) || url.origin !== origin) return null;
    const route = performanceRoute(url.pathname);
    if (!route || (event.route !== undefined && performanceRoute(event.route) !== route)) return null;
    url.search = "";
    url.hash = "";
    url.username = "";
    url.password = "";
    url.pathname = route;
    return { ...event, url: url.toString() };
  } catch { return null; }
}
