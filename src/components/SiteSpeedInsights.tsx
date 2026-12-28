"use client";

import { useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { SpeedInsights } from "@vercel/speed-insights/react";
import type { BeforeSendMiddleware } from "@vercel/speed-insights";
import { performanceAllowed, performanceRoute, scrubPerformanceEvent, SPEED_SAMPLE_RATE } from "../lib/speedInsights";

type PrivacyNavigator = Navigator & { globalPrivacyControl?: boolean };
const subscribe = () => () => {};
const serverSnapshot = () => false;
function clientSnapshot() {
  return performanceAllowed(navigator as PrivacyNavigator);
}
const beforeSend: BeforeSendMiddleware = (event) => {
  if (!clientSnapshot()) return null;
  return scrubPerformanceEvent(event, window.location.origin);
};

export default function SiteSpeedInsights() {
  const allowed = useSyncExternalStore(subscribe, clientSnapshot, serverSnapshot);
  const route = performanceRoute(usePathname());
  // Don't inject the SDK's script in opt-out browsers, dev, or excluded initial routes.
  // The React adapter lets us supply an explicit route instead of using query parameters.
  if (!allowed || !route || process.env.NODE_ENV !== "production") return null;
  return <SpeedInsights
    framework="next"
    route={route}
    configString={process.env.NEXT_PUBLIC_VERCEL_OBSERVABILITY_CLIENT_CONFIG}
    basePath={process.env.NEXT_PUBLIC_VERCEL_OBSERVABILITY_BASEPATH}
    beforeSend={beforeSend}
    sampleRate={SPEED_SAMPLE_RATE}
    softNavs={false}
    debug={false}
  />;
}
