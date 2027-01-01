import type { Verdict } from "../lib/types";

const labels: Record<Verdict, string> = {
  bad: "Source detected",
  warn: "Check closer",
  unknown: "Insufficient data",
  clear: "No matching terms",
};

export default function VerdictScale({ verdict }: { verdict: Verdict }) {
  return (
    <div className="bg-glutify-panel px-5 pb-1 pt-4 text-xs font-bold text-glutify-ink-dim">
      <span className="rounded-full border border-glutify-line px-3 py-1.5">
        {labels[verdict]} · Ingredient screening only
      </span>
    </div>
  );
}
