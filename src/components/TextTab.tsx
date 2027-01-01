"use client";

import { useState } from "react";
import { checkIngredientsText, MAX_INGREDIENT_CHARS } from "../lib/glutenCheck";
import { CheckResult } from "../lib/types";

export default function TextTab({
  onResult, onReset, initialExample = false,
}: {
  onResult: (result: CheckResult, sample?: boolean) => void;
  onReset: () => void;
  initialExample?: boolean;
}) {
  const example = "Example ingredients: rice flour, sugar, salt. May contain wheat.";
  const [text, setText] = useState(initialExample ? example : "");

  function handleCheck() {
    if (!text.trim() || text.length > MAX_INGREDIENT_CHARS) return;
    onResult(checkIngredientsText(text), text.trim() === example);
  }

  return (
    <div>
      <h2 className="font-display mb-1 text-[23px] font-extrabold tracking-tight">Check ingredients</h2>
      <p className="mb-3 text-xs text-glutify-ink-dim">Paste the complete ingredient list and any Contains / May Contain statements (English or French).</p>
      <button type="button" onClick={() => { setText(example); onReset(); }} className="mb-2 min-h-8 text-xs font-bold underline underline-offset-2 text-glutify-ink-dim">
        Try an example label
      </button>
      <textarea
        value={text}
        onChange={(e) => { setText(e.target.value); onReset(); }}
        aria-label="Full ingredient and allergen text"
        aria-describedby="ingredient-length"
        placeholder="e.g. Wheat flour, sugar, palm oil, salt, natural flavoring, soy lecithin..."
        className="min-h-[120px] w-full resize-y rounded-2xl border-[1.5px] border-glutify-line bg-glutify-panel-2 p-3.5 text-base text-glutify-ink placeholder:text-glutify-ink-dim/60 focus:outline-none focus:border-glutify-lime-deep"
      />
      <p id="ingredient-length" className="mt-1 text-right text-xs text-glutify-ink-dim">{text.length.toLocaleString()}/{MAX_INGREDIENT_CHARS.toLocaleString()}</p>
      {text.length > MAX_INGREDIENT_CHARS && <p role="alert" className="mt-1 text-xs font-semibold text-[#855500]">Text is too long. Enter the ingredient and allergen label within 12,000 characters; no text has been removed.</p>}
      <button
        onClick={handleCheck}
        disabled={!text.trim() || text.length > MAX_INGREDIENT_CHARS}
        className="mt-2.5 w-full rounded-full bg-glutify-ink py-4 text-[14.5px] font-extrabold tracking-tight text-glutify-lime transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
      >
        Check Ingredients
      </button>
    </div>
  );
}
