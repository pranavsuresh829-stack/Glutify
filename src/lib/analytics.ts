import type { BeforeSendEvent } from "@vercel/analytics";

// Only public page views are needed. Do not send user input, result details or custom events.
export function scrubAnalyticsEvent(event: BeforeSendEvent): BeforeSendEvent | null {
  if (event.type !== "pageview") return null;
  try {
    const url = new URL(event.url);
    if (!["http:", "https:"].includes(url.protocol)) return null;
    if (!["/", "/about", "/about/", "/privacy", "/privacy/"].includes(url.pathname)) return null;
    url.search = "";
    url.hash = "";
    url.username = "";
    url.password = "";
    return { type: "pageview", url: url.toString() };
  } catch { return null; }
}
