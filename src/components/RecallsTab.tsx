"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, ArrowUpRight, RefreshCw } from "lucide-react";
import type { RecallFeedResponse } from "../lib/recalls";

const OFFICIAL = "https://recalls-rappels.canada.ca/en";
const dateLabel = (date: string) => new Date(date + "T12:00:00Z").toLocaleDateString("en-CA", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

export default function RecallsTab() {
  const [feed, setFeed] = useState<RecallFeedResponse | null>(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/recalls", { signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error("Feed unavailable");
        const data: RecallFeedResponse = await response.json();
        if (!Array.isArray(data.notices) || !Array.isArray(data.unavailable) || !Number.isFinite(Date.parse(data.checkedAt))) throw new Error("Invalid feed");
        if (!controller.signal.aborted) { setFeed(data); setError(false); }
      })
      .catch(() => { if (!controller.signal.aborted) setError(true); });
    return () => controller.abort();
  }, [attempt]);

  function retry() {
    setFeed(null);
    setError(false);
    setAttempt(a => a + 1);
  }
  return (
    <section aria-label="Canadian food recalls">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-extrabold tracking-tight">Canadian food recalls</h2>
          <p className="mt-1 text-xs leading-relaxed text-glutify-ink-dim">Recent gluten and wheat notices from the Government of Canada.</p>
        </div>
        <span className="rounded-full bg-glutify-warn-bg p-2 text-glutify-warn"><AlertTriangle size={20} aria-hidden="true" /></span>
      </div>
      <div className="mt-3 rounded-xl bg-glutify-panel-2 p-3 text-xs leading-relaxed">
        Recalls can apply to specific sizes, UPCs, lots and dates. Open the official notice and compare your package. No matching notice does <strong>not</strong> mean a food is safe.
      </div>
      <div aria-live="polite" className="mt-4">
        {!feed && !error && <p className="py-4 text-sm text-glutify-ink-dim">Loading official notices…</p>}
        {error && <div className="rounded-xl border border-glutify-line p-3 text-sm">
          <p className="font-semibold">Couldn&apos;t load the recall feed.</p>
          <p className="mt-1 text-xs text-glutify-ink-dim">Open the official database below for current notices.</p>
          <button onClick={retry} className="mt-3 flex items-center gap-2 rounded-full border border-glutify-line px-3 py-2 text-xs font-bold"><RefreshCw size={14} /> Try again</button>
        </div>}
        {feed && (
          <>
            {feed.unavailable.length > 0 && <p className="mb-3 rounded-lg bg-glutify-warn-bg p-3 text-xs font-bold text-glutify-warn">Some feeds could not load. This list is incomplete.</p>}
            <div className="mb-2 flex items-center justify-between gap-2">
              <p className="text-xs text-glutify-ink-dim">Feed checked {new Date(feed.checkedAt).toLocaleString("en-CA", { dateStyle: "medium", timeStyle: "short" })}</p>
              <button onClick={retry} aria-label="Refresh notices" className="rounded-full border border-glutify-line p-2"><RefreshCw size={14} /></button>
            </div>
            {!feed.notices.length && <p className="py-3 text-sm font-medium">No entries were returned by the latest feeds. Check the official database for all notices.</p>}
            <ul className="space-y-2.5">
              {feed.notices.map(notice => (
                <li key={notice.url}>
                  <a href={notice.url} target="_blank" rel="noreferrer" className="block rounded-2xl border border-glutify-line p-3 hover:border-glutify-ink">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wide text-glutify-warn">{notice.topics.join(" / ")}</span>
                      <span className="text-[11px] text-glutify-ink-dim">{dateLabel(notice.date)}</span>
                    </div>
                    <div className="mt-1.5 flex items-start gap-2">
                      <p className="min-w-0 flex-1 text-sm font-bold leading-snug">{notice.title}</p>
                      <ArrowUpRight size={16} className="flex-shrink-0 text-glutify-ink-dim" aria-hidden="true" />
                    </div>
                  </a>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
      <div className="mt-4 flex flex-col gap-2">
        <a href={OFFICIAL} target="_blank" rel="noreferrer" className="rounded-full bg-glutify-ink py-3 text-center text-sm font-bold text-glutify-lime">Search all official recalls</a>
        <a href={OFFICIAL + "/subscribe"} target="_blank" rel="noreferrer" className="rounded-full border border-glutify-line py-3 text-center text-sm font-bold">Subscribe to government alerts</a>
      </div>
      <p className="mt-3 text-[11px] text-glutify-ink-dim">Source: Government of Canada, Recalls and Safety Alerts. <a href="https://open.canada.ca/en/open-government-licence-canada" className="underline" target="_blank" rel="noreferrer">Open Government Licence – Canada.</a> This is a recent feed, not a full recall history or a product safety check.</p>
    </section>
  );
}
