"use client";

import { Analytics } from "@vercel/analytics/next";
import { scrubAnalyticsEvent } from "../lib/analytics";
import type { BeforeSendEvent } from "@vercel/analytics";

function beforeSend(event: BeforeSendEvent) {
  if (navigator.doNotTrack === "1" || (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl) return null;
  return scrubAnalyticsEvent(event);
}

export default function SiteAnalytics() {
  // The SDK does not collect custom scan events and is deferred until hydration.
  return <Analytics beforeSend={beforeSend} debug={false} />;
}
