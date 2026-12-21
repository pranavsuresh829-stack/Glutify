"use client";

import { CheckResult } from "../lib/types";
import { ResultMascot } from "./Mascot";
import VerdictScale from "./VerdictScale";

const VERDICT_STYLES: Record<CheckResult["verdict"], { bg: string; text: string }> = {
  clear: { bg: "bg-glutify-panel-2", text: "text-glutify-ink" },
  unknown: { bg: "bg-glutify-panel-2", text: "text-glutify-ink" },
  warn: { bg: "bg-glutify-warn-bg", text: "text-glutify-warn" },
  bad: { bg: "bg-glutify-danger-bg", text: "text-glutify-danger" },
};

export default function ResultCard({
  result,
  saved,
  onToggleSaved,
  onCheckLabel,
}: {
  result: CheckResult;
  saved: boolean;
  onToggleSaved: () => void;
  onCheckLabel?: () => void;
}) {
  const style = VERDICT_STYLES[result.verdict];

  return (
    <div className="mx-4 mb-4 animate-fade-up overflow-hidden rounded-3xl border-[1.5px] border-glutify-line">
      <div className={`flex items-center gap-3.5 px-[21px] py-[19px] ${style.bg}`}>
        <div className="w-[60px] flex-shrink-0">
          <ResultMascot state={result.verdict} />
        </div>
        <div>
          <div className={`font-display text-[22px] font-extrabold tracking-tight ${style.text}`}>
            {result.title}
          </div>
          <div className={`mt-0.5 text-[12.5px] font-medium opacity-80 ${style.text}`}>
            {result.subtitle}
          </div>
        </div>
      </div>

      <VerdictScale verdict={result.verdict} />

      <div className="bg-glutify-panel px-[21px] pb-5 pt-4">
        {result.productName && (
          <div className="font-display mb-2.5 text-base font-bold">{result.productName}</div>
        )}

        {result.brand && <p className="mb-2 text-xs text-glutify-ink-dim">{result.brand}</p>}
        {result.source && (
          <div className="mb-3 space-y-1 text-xs text-glutify-ink-dim">
            <p>Source: {result.source === "Open Food Facts" && result.barcode ? (
              <a href={`https://world.openfoodfacts.org/product/${result.barcode}`} target="_blank" rel="noreferrer" className="underline">Open Food Facts (community data)</a>
            ) : result.source === "USDA FoodData Central" ? (
              <a href={result.sourceRecordId ? `https://fdc.nal.usda.gov/food-details/${result.sourceRecordId}/nutrients` : "https://fdc.nal.usda.gov/"} target="_blank" rel="noreferrer" className="underline">USDA FoodData Central</a>
            ) : result.source}</p>
            {result.barcode && <p>Barcode: {result.barcode}</p>}
            {result.recordMarket && <p>Database market: {result.recordMarket}</p>}
            {result.sourceNote && <p className="rounded-lg bg-glutify-panel-2 p-2">{result.sourceNote}</p>}
            {result.recordUpdatedAt && Number.isFinite(result.recordUpdatedAt) && (
              <p>{result.source === "USDA FoodData Central" ? "Database record published: " : "Database record updated: "}{new Date(result.recordUpdatedAt * 1000).toLocaleDateString()}</p>
            )}
          </div>
        )}
        {result.flags.length === 0 ? (
          <div className="py-1.5 text-sm font-semibold text-glutify-ink-dim">
            {result.verdict === "unknown" ? "Check the physical label or submit a clear photo of the full ingredients." : "No matching terms in the available text. This is not confirmation that the food is gluten-free."}
          </div>
        ) : (
          <ul className="list-none">
            {result.flags.map((f, i) => {
              const dotColor = f.tag === "definite" ? "bg-glutify-danger" : "bg-glutify-warn";
              const tagStyle =
                f.tag === "definite"
                  ? "bg-glutify-danger-bg text-glutify-danger"
                  : "bg-glutify-warn-bg text-glutify-warn";
              const tagLabel = f.tag === "definite" ? "Contains" : f.tag === "check" ? "Check" : "Warning";
              return (
                <li
                  key={`${f.label}-${i}`}
                  className="flex items-center gap-2.5 border-b border-glutify-line py-2.5 text-sm last:border-b-0"
                >
                  <span className={`h-2.5 w-2.5 flex-shrink-0 rounded-full ${dotColor}`} />
                  <span className="font-mono flex-1 text-[12.5px]">{f.label}</span>
                  <span className={`flex-shrink-0 rounded-full px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide ${tagStyle}`}>
                    {tagLabel}
                  </span>
                </li>
              );
            })}
          </ul>
        )}

        {result.rawText && (
          <details className="mt-4 rounded-xl border border-glutify-line p-3 text-xs">
            <summary className="cursor-pointer font-bold">Ingredient text checked</summary>
            <p className="mt-2 whitespace-pre-wrap break-words text-glutify-ink-dim">{result.rawText}</p>
          </details>
        )}
        <p className="mt-3 rounded-xl bg-glutify-panel-2 p-3 text-xs leading-relaxed text-glutify-ink">
          Always check the actual package, including allergen and precautionary statements. Ingredients can change. Glutify cannot confirm cross-contact or certify a food is safe for celiac disease or allergies.
        </p>
        {onCheckLabel && result.barcode && (
          <button onClick={onCheckLabel} className="mt-3 w-full rounded-full bg-glutify-ink py-3 text-sm font-bold text-glutify-lime">
            Check the actual ingredient label
          </button>
        )}
        <button
          disabled={result.verdict === "unknown"}
          onClick={onToggleSaved}
          className={`mt-3.5 w-full rounded-full border-[1.5px] py-2.5 text-[13px] font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
            saved
              ? "border-glutify-lime bg-glutify-lime text-glutify-ink"
              : "border-glutify-line bg-transparent text-glutify-ink hover:border-glutify-lime-deep"
          }`}
        >
          {result.verdict === "unknown" ? "Insufficient data to save a result" : saved ? "★ Saved to my list" : "☆ Save to my list"}
        </button>
      </div>
    </div>
  );
}
