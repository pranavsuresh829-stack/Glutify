"use client";

import { useState } from "react";
import { clearHistory, loadHistory, setHistorySaved, timeAgo, VERDICT_LABEL } from "../lib/storage";
import { ScanHistoryEntry } from "../lib/types";
import { MiniMascot } from "./Mascot";

const DOT_COLOR: Record<ScanHistoryEntry["verdict"], string> = {
  clear: "bg-glutify-ink-dim",
  unknown: "bg-glutify-ink-dim",
  warn: "bg-glutify-warn",
  bad: "bg-glutify-danger",
};

export default function HistoryTab() {
  const [initial] = useState(loadHistory);
  const [history, setHistory] = useState<ScanHistoryEntry[]>(initial.ok ? initial.history : []);
  const [error, setError] = useState(initial.ok ? "" : initial.message);
  const [filter, setFilter] = useState<"all" | "saved">("all");
  function toggleSaved(id: string, currentlySaved: boolean) {
    const updated = setHistorySaved(id, !currentlySaved);
    if (updated.ok) { setHistory(updated.history); setError(""); } else setError(updated.message);
  }

  function handleClear() {
    if (confirm("Clear your entire scan history? Saved items will be removed too.")) {
      const updated = clearHistory();
      if (updated.ok) { setHistory([]); setError(""); } else setError(updated.message);
    }
  }

  const visible = filter === "saved" ? history.filter((h) => h.saved) : history;

  return (
    <div>
      <div className="mb-3.5 flex items-center justify-between">
        <h2 className="text-xs font-bold uppercase tracking-wide text-glutify-ink-dim">Your Scans</h2>
        <button
          onClick={handleClear}
          className="min-h-11 rounded-full border-[1.5px] border-glutify-line px-3 py-1.5 text-[11.5px] font-bold text-glutify-ink-dim hover:border-glutify-danger hover:text-glutify-danger"
        >
          Clear all
        </button>
      </div>

      <div className="mb-3.5 flex gap-2">
        <button
          aria-pressed={filter === "all"}
          onClick={() => setFilter("all")}
          className={`min-h-11 flex-1 rounded-full border-[1.5px] py-2 text-[12.5px] font-bold transition ${
            filter === "all" ? "border-glutify-ink bg-glutify-ink text-glutify-lime" : "border-glutify-line text-glutify-ink-dim"
          }`}
        >
          All scans
        </button>
        <button
          aria-pressed={filter === "saved"}
          onClick={() => setFilter("saved")}
          className={`min-h-11 flex-1 rounded-full border-[1.5px] py-2 text-[12.5px] font-bold transition ${
            filter === "saved" ? "border-glutify-ink bg-glutify-ink text-glutify-lime" : "border-glutify-line text-glutify-ink-dim"
          }`}
        >
          ★ Saved
        </button>
      </div>

      <p className="mb-3 text-xs text-glutify-ink-dim">Past checks are not current product verification. Check the physical label every time.</p>
      {error && <p role="alert" className="mb-3 rounded-xl bg-glutify-warn-bg p-3 text-xs font-semibold text-[#855500]">{error}</p>}
      <div className="flex flex-col gap-2.5">
        {visible.length === 0 && !error && (
          <div className="py-6 text-center text-[13px] leading-relaxed text-glutify-ink-dim">
            <div className="flex justify-center">
              <MiniMascot size={64} mood="idle" />
            </div>
            <div className="mt-2.5">
              {filter === "saved" ? (
                <>
                  No saved items yet.
                  <br />
                  Tap ☆ on any result to keep it here.
                </>
              ) : (
                <>
                  No scans yet.
                  <br />
                  Your history builds up here as you go.
                </>
              )}
            </div>
          </div>
        )}
        {visible.map((h) => (
          <div
            key={h.id}
            className="flex items-center gap-3 rounded-2xl border-[1.5px] border-glutify-line bg-glutify-panel-2 px-3.5 py-3"
          >
            <span className={`h-[11px] w-[11px] flex-shrink-0 rounded-full ${DOT_COLOR[h.verdict]}`} />
            <div className="min-w-0 flex-1">
              <div className="truncate text-[13.5px] font-bold">{h.name}</div>
              <div className="mt-0.5 text-[11px] text-glutify-ink-dim">
                {VERDICT_LABEL[h.verdict]} · {timeAgo(h.when)}
              </div>
            </div>
            <button
              aria-label={h.saved ? "Remove saved item" : "Save item"}
              aria-pressed={h.saved}
              onClick={() => toggleSaved(h.id, h.saved)}
              className={`flex min-h-11 min-w-11 flex-shrink-0 items-center justify-center rounded-xl text-xl leading-none ${h.saved ? "text-glutify-lime-deep" : "text-glutify-ink-dim"}`}
            >
              {h.saved ? "★" : "☆"}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
