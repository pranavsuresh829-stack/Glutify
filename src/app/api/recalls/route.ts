import { boundedResponseText } from "../../../lib/boundedResponse";
import { mergeRecalls, parseRecallFeed, RECALL_FEEDS, type RecallTopic } from "../../../lib/recalls";

import { reportOperationalEvent } from "../../../lib/monitoring";

export const dynamic = "force-dynamic";
export const maxDuration = 15;

export async function GET() {
  const topics: RecallTopic[] = ["gluten", "wheat"];
  const feeds = await Promise.allSettled(topics.map(async topic => {
    const response = await fetch(RECALL_FEEDS[topic], { signal: AbortSignal.timeout(6500), cache: "no-store", redirect: "error" });
    if (!response.ok) throw new Error("Feed unavailable");
    const xml = await boundedResponseText(response, 1_000_000);
    return parseRecallFeed(xml, topic);
  }));
  const unavailable = topics.filter((_, index) => feeds[index].status === "rejected");
  const notices = mergeRecalls(feeds.flatMap(feed => feed.status === "fulfilled" ? feed.value : []));
  if (unavailable.length) reportOperationalEvent(unavailable.length === topics.length ? "recalls_unavailable" : "recalls_partial");
  return Response.json({ notices, unavailable, checkedAt: new Date().toISOString() }, {
    status: unavailable.length === topics.length ? 503 : 200,
    headers: { "Cache-Control": unavailable.length ? "no-store" : "public, s-maxage=900, stale-while-revalidate=300" },
  });
}
