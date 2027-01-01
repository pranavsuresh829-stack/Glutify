// Bounded, fixed-shape event logs. Never include user input, URLs or error objects.
const events = {
  usda_unavailable: "error",
  usda_rate_limited: "warn",
  recalls_partial: "warn",
  recalls_unavailable: "error",
} as const;
type OperationalEvent = keyof typeof events;
const last = new Map<OperationalEvent, number>();

export function reportOperationalEvent(event: OperationalEvent, now = Date.now()) {
  if (!Object.prototype.hasOwnProperty.call(events, event)) return;
  const previous = last.get(event);
  if (previous !== undefined && now >= previous && now - previous < 60_000) return;
  last.set(event, now);
  console[events[event]](JSON.stringify({ service: "glutify", event }));
}
