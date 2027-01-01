import { XMLParser, XMLValidator } from "fast-xml-parser";

export const RECALL_FEEDS = {
  gluten: "https://recalls-rappels.canada.ca/en/feed/allergens-gluten-alerts-recalls",
  wheat: "https://recalls-rappels.canada.ca/en/feed/allergens-wheat-alerts-recalls",
} as const;
export type RecallTopic = keyof typeof RECALL_FEEDS;
export interface RecallNotice {
  title: string;
  url: string;
  date: string;
  topics: RecallTopic[];
}
export interface RecallFeedResponse {
  notices: RecallNotice[];
  checkedAt: string;
  unavailable: RecallTopic[];
}

const parser = new XMLParser({ ignoreAttributes: true, parseTagValue: false, trimValues: true });

export function parseRecallFeed(xml: string, topic: RecallTopic): RecallNotice[] {
  // Official feeds are small. Reject DTD/entity declarations and malformed input.
  if (xml.length > 250_000 || /<!\s*(?:DOCTYPE|ENTITY)/i.test(xml) || XMLValidator.validate(xml) !== true) {
    throw new Error("Invalid recall feed");
  }
  const channel = parser.parse(xml)?.rss?.channel;
  if (!channel || typeof channel !== "object" || typeof channel.title !== "string") throw new Error("Invalid recall channel");
  const raw = channel.item;
  const items = raw == null ? [] : Array.isArray(raw) ? raw : [raw];
  const output: RecallNotice[] = [];
  for (const item of items) {
    if (!item || typeof item.title !== "string" || typeof item.link !== "string" || typeof item.pubDate !== "string") continue;
    try {
      const url = new URL(item.link);
      if (url.origin !== "https://recalls-rappels.canada.ca" || !url.pathname.startsWith("/en/alert-recall/") || url.username || url.password) continue;
      const date = /^\d{4}-\d{2}-\d{2}/.exec(item.pubDate)?.[0] || new Date(item.pubDate).toISOString().slice(0, 10);
      const title = item.title.trim().slice(0, 350);
      if (!title || !Number.isFinite(Date.parse(date))) continue;
      url.hash = "";
      url.search = "";
      output.push({ title, url: url.href, date, topics: [topic] });
    } catch { /* malformed item */ }
  }
  // A feed with listed items but none parseable is unavailable, not empty.
  if (items.length && !output.length) throw new Error("No valid entries");
  return output;
}

export function mergeRecalls(notices: RecallNotice[]): RecallNotice[] {
  const unique = new Map<string, RecallNotice>();
  for (const notice of notices) {
    const existing = unique.get(notice.url);
    unique.set(notice.url, existing ? {
      ...(notice.date >= existing.date ? notice : existing),
      topics: [...new Set([...existing.topics, ...notice.topics])],
    } : notice);
  }
  return [...unique.values()].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 20);
}
