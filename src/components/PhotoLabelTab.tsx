"use client";

import { ChangeEvent, useEffect, useRef, useState } from "react";
import { Upload } from "lucide-react";
import { checkIngredientsText } from "../lib/glutenCheck";
import type { CheckResult } from "../lib/types";

export default function PhotoLabelTab({ onResult, onReset }: {
  onResult: (result: CheckResult) => void;
  onReset: () => void;
}) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(false);
  const [reviewText, setReviewText] = useState<string | null>(null);
  const [verified, setVerified] = useState(false);
  const generation = useRef(0);
  const urlRef = useRef<string | null>(null);

  useEffect(() => () => {
    generation.current++;
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
  }, []);

  function handleFile(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    generation.current++;
    onReset();
    setLoading(false);
    setStatus("");
    setReviewText(null);
    setVerified(false);
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    urlRef.current = URL.createObjectURL(f);
    setPreviewUrl(urlRef.current);
    setFile(f);
    e.target.value = "";
  }

  async function readLabel() {
    if (!file || loading) return;
    const id = ++generation.current;
    onReset();
    setLoading(true);
    setVerified(false);
    setReviewText(null);
    setStatus("Reading label…");
    try {
      const Tesseract = await import("tesseract.js");
      const { data: { text, confidence } } = await Tesseract.recognize(file, "eng+fra", {
        logger: m => {
          if (id === generation.current && m.status === "recognizing text")
            setStatus(`Reading label… ${Math.round(m.progress * 100)}%`);
        },
      });
      if (id !== generation.current) return;
      setReviewText(text.trim());
      setStatus(!text.trim() || confidence < 75
        ? "Text recognition may be incomplete. Correct the text or take a sharper photo."
        : "Review every word against the package before checking.");
    } catch {
      if (id === generation.current) setStatus("Couldn't read the label. Try a clearer photo or paste the text.");
    } finally {
      if (id === generation.current) setLoading(false);
    }
  }

  function checkReviewedText() {
    if (!verified || !reviewText?.trim()) return;
    onResult(checkIngredientsText(reviewText, "Reviewed photo text"));
  }

  return (
    <div>
      <h2 className="mb-2 text-xs font-bold uppercase tracking-wide text-glutify-ink-dim">
        Photo of Ingredients Label
      </h2>
      <p className="mb-3.5 text-xs text-glutify-ink-dim">Capture the complete ingredients and allergen warnings in English or French. You will review the extracted text before checking.</p>
      <input type="file" accept="image/*" capture="environment" onChange={handleFile} className="sr-only" id="label-photo-input" />
      <label htmlFor="label-photo-input" className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-glutify-line bg-glutify-panel-2 py-9 text-center text-[13.5px] font-semibold text-glutify-ink-dim hover:border-glutify-lime-deep">
        <Upload className="h-4 w-4" /> Tap to take a photo or upload a label image
      </label>
      {previewUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={previewUrl} alt="Ingredients label preview" className="mt-3 max-w-full rounded-2xl" />
      )}
      {file && <button onClick={readLabel} disabled={loading}
        className="mt-3 w-full rounded-full bg-glutify-ink py-4 text-[14.5px] font-extrabold text-glutify-lime disabled:opacity-40">
        {loading ? "Reading…" : "Read label"}
      </button>}
      <p role="status" className="mt-2.5 min-h-[16px] text-[12.5px] font-semibold text-glutify-ink-dim">{status}</p>
      {reviewText !== null && (
        <div className="mt-4 space-y-3">
          <label htmlFor="review-photo-text" className="text-sm font-bold">Review and correct extracted text</label>
          <textarea id="review-photo-text" className="min-h-[140px] w-full rounded-2xl border border-glutify-line bg-glutify-panel-2 p-3 text-sm" value={reviewText}
            onChange={e => { setReviewText(e.target.value); setVerified(false); onReset(); }} />
          <label className="flex items-start gap-2 text-xs leading-relaxed">
            <input type="checkbox" checked={verified} onChange={e => { setVerified(e.target.checked); onReset(); }} />
            I compared this text to the entire physical ingredients list and any allergen or precautionary statements.
          </label>
          <button onClick={checkReviewedText} disabled={!verified || !reviewText.trim()} className="w-full rounded-full bg-glutify-ink py-4 text-sm font-bold text-glutify-lime disabled:opacity-40">Check reviewed text</button>
        </div>
      )}
    </div>
  );
}
