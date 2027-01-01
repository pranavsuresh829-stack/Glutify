"use client";

import { useState } from "react";
import { Package, Info, ScanLine } from "lucide-react";
import { CheckResult } from "../lib/types";
import { ResultMascot } from "./Mascot";
import { trustedOffImage } from "../lib/productImage";

const VERDICT_STYLES: Record<CheckResult["verdict"], { bg: string; text: string }> = {
  clear: { bg: "bg-glutify-panel-2", text: "text-glutify-ink" },
  unknown: { bg: "bg-glutify-panel-2", text: "text-glutify-ink" },
  warn: { bg: "bg-glutify-warn-bg", text: "text-[#855500]" },
  bad: { bg: "bg-glutify-danger-bg", text: "text-[#9d2525]" },
};

export default function ResultCard({
  result,
  saved,
  canSave = true,
  historyError = "",
  isSample = false,
  onToggleSaved,
  onCheckLabel,
}: {
  result: CheckResult;
  saved: boolean;
  canSave?: boolean;
  historyError?: string;
  isSample?: boolean;
  onToggleSaved: () => void;
  onCheckLabel?: () => void;
}) {
  const style = VERDICT_STYLES[result.verdict];
  const [failedImage, setFailedImage] = useState<string | null>(null);
  const imageUrl = result.source === "Open Food Facts" && result.barcode ? trustedOffImage(result.productImage, result.barcode) : undefined;
  const showImage = imageUrl && failedImage !== imageUrl;
  const sourceUrl = result.source === "Open Food Facts" && result.barcode ?
    `https://world.openfoodfacts.org/product/${result.barcode}` : undefined;

  return (
    <div className="mx-4 mb-4 motion-safe:animate-fade-up overflow-hidden rounded-3xl border-[1.5px] border-glutify-line">
      {isSample && <p className="bg-glutify-panel px-5 py-2 text-xs font-semibold text-glutify-ink-dim">Sample label · Not a real product</p>}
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

      <div className="bg-glutify-panel px-[21px] pb-5 pt-4">
        {result.barcode && (
          <div className="mb-4 rounded-2xl border border-glutify-line bg-glutify-panel-2 p-3.5">
            <div className="flex items-center gap-3.5">
              <div className="flex h-[90px] w-[76px] shrink-0 items-center justify-center overflow-hidden rounded-xl border border-glutify-line bg-white">
                {showImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={imageUrl} alt="Community product photo" width={76} height={90} className="h-full w-full object-contain" referrerPolicy="no-referrer" onError={() => setFailedImage(imageUrl)} />
                ) : <Package size={30} strokeWidth={1.5} className="text-glutify-ink-dim" aria-hidden="true" />}
              </div>
              <div className="min-w-0 flex-1">
                {result.brand && <p className="text-xs font-semibold text-glutify-ink-dim break-words">{result.brand}</p>}
                <h3 className="font-display mt-1 break-words text-lg font-extrabold leading-tight">{result.productName || "Product record"}</h3>
                <p className="mt-2 flex items-center gap-1.5 break-all font-mono text-xs text-glutify-ink-dim"><ScanLine size={14} className="shrink-0" aria-hidden="true" /> {result.barcode}</p>
              </div>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-glutify-ink-dim">{showImage ? <>Photo: <a className="underline" href={sourceUrl} target="_blank" rel="noreferrer">Open Food Facts contributors</a> (<a className="underline" href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noreferrer">CC BY-SA</a>). Compare with your actual package.</> : "No product photo available. Compare the name and barcode with your package."}</p>
          </div>
        )}
        {result.source && (
          <div className="mb-3 space-y-1 text-xs text-glutify-ink-dim">
            <p>Source: {result.source === "Open Food Facts" && result.barcode ? (
              <a href={`https://world.openfoodfacts.org/product/${result.barcode}`} target="_blank" rel="noreferrer" className="underline">Open Food Facts (community data)</a>
            ) : result.source === "USDA FoodData Central" ? (
              <a href={result.sourceRecordId ? `https://fdc.nal.usda.gov/food-details/${result.sourceRecordId}/nutrients` : "https://fdc.nal.usda.gov/"} target="_blank" rel="noreferrer" className="underline">USDA FoodData Central</a>
            ) : result.source}</p>

            {result.recordMarket && <p>Database market: {result.recordMarket}</p>}
            {result.sourceNote && <p className="rounded-lg bg-glutify-panel-2 p-2">{result.sourceNote}</p>}
            {result.recordUpdatedAt && Number.isFinite(result.recordUpdatedAt) && (
              <p>{result.source === "USDA FoodData Central" ? "Database record published: " : "Database record updated: "}{new Date(result.recordUpdatedAt * 1000).toLocaleDateString()}</p>
            )}
          </div>
        )}
        <h3 className="mb-2 mt-4 text-xs font-extrabold uppercase tracking-wide text-glutify-ink-dim">Ingredient flags</h3>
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
                  ? "bg-glutify-danger-bg text-[#9d2525]"
                  : "bg-glutify-warn-bg text-[#855500]";
              const tagLabel = f.tag === "definite" ? "Term found" : f.tag === "check" ? "Check" : "Warning";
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
        <p className="mt-3 flex items-start gap-2 rounded-xl bg-glutify-panel-2 p-3 text-xs leading-relaxed text-glutify-ink">
          <Info size={16} className="mt-0.5 shrink-0 text-glutify-ink-dim" aria-hidden="true" /> <span>Beta screening only. Do not use this result to decide whether food is safe to eat. Check the current physical package, including allergen and precautionary statements. Glutify screens gluten-related terms only, not other food allergens, and cannot detect cross-contact.</span>
        </p>
        {onCheckLabel && result.barcode && (
          <button onClick={onCheckLabel} className="mt-3 w-full rounded-full bg-glutify-ink py-3 text-sm font-bold text-glutify-lime">
            Check the actual ingredient label
          </button>
        )}
        {historyError && <p role="alert" className="mt-3 rounded-xl bg-glutify-warn-bg p-3 text-xs font-semibold text-[#855500]">{historyError}</p>}
        <button
          disabled={isSample || result.verdict === "unknown" || !canSave}
          onClick={onToggleSaved}
          className={`mt-3.5 w-full rounded-full border-[1.5px] py-2.5 text-[13px] font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
            saved
              ? "border-glutify-lime bg-glutify-lime text-glutify-ink"
              : "border-glutify-line bg-transparent text-glutify-ink hover:border-glutify-lime-deep"
          }`}
        >
          {isSample ? "Sample checks are not saved" : result.verdict === "unknown" ? "Insufficient data to save a result" : !canSave ? "History unavailable" : saved ? "★ Saved to my list" : "☆ Save to my list"}
        </button>
      </div>
    </div>
  );
}
