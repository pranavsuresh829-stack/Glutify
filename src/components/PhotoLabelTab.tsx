"use client";

import { ChangeEvent, useEffect, useRef, useState } from "react";
import { Camera, Upload, ShieldCheck } from "lucide-react";
import { readLabelImage } from "../lib/labelOcr";
import { imageInputError } from "../lib/imageInput";
import { checkIngredientsText, MAX_INGREDIENT_CHARS } from "../lib/glutenCheck";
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
  const controllerRef = useRef<AbortController | null>(null);

  useEffect(() => () => {
    generation.current++;
    controllerRef.current?.abort();
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
  }, []);

  function handleFile(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    e.target.value = "";
    generation.current++;
    controllerRef.current?.abort();
    controllerRef.current = null;
    onReset();
    setLoading(false);
    setReviewText(null);
    setVerified(false);
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    urlRef.current = null;
    setPreviewUrl(null);
    setFile(null);
    const validationError = imageInputError(f);
    if (validationError) {
      setStatus(validationError);
      return;
    }
    setStatus("");
    urlRef.current = URL.createObjectURL(f);
    setPreviewUrl(urlRef.current);
    setFile(f);
  }

  async function readLabel() {
    if (!file || loading) return;
    const id = ++generation.current;
    onReset();
    setLoading(true);
    setVerified(false);
    setReviewText(null);
    setStatus("Preparing on-device label reader…");
    const controller = new AbortController();
    controllerRef.current = controller;
    try {
      const { text, confidence } = await readLabelImage(file, controller.signal, message => {
        if (id === generation.current) setStatus(message);
      });
      if (id !== generation.current) return;
      setReviewText(text.trim());
      setStatus(!text.trim() || confidence < 75
        ? "Text recognition may be incomplete. Correct the text or take a sharper photo."
        : "Review every word against the package before checking.");
    } catch {
      if (id === generation.current) {
        setStatus("Couldn't read the label. Try a clearer photo or enter the full label text manually.");
        setReviewText("");
      }
    } finally {
      if (id === generation.current) { setLoading(false); controllerRef.current = null; }
    }
  }

  function cancelRead() {
    generation.current++;
    controllerRef.current?.abort();
    controllerRef.current = null;
    setLoading(false);
    setStatus("Reading cancelled. Try again or enter the label manually.");
    setReviewText("");
    setVerified(false);
    onReset();
  }

  function checkReviewedText() {
    if (!verified || !reviewText?.trim() || reviewText.length > MAX_INGREDIENT_CHARS) return;
    onResult(checkIngredientsText(reviewText, "Reviewed photo text"));
  }

  return (
    <div>
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-[23px] font-extrabold tracking-tight">Read a label</h2>
          <p className="mt-1 text-[13px] leading-relaxed text-glutify-ink-dim">Photograph the full ingredients and allergen statements in English or French.</p>
        </div>
        <Camera size={25} className="mt-1 shrink-0 text-glutify-ink-dim" aria-hidden="true" />
      </div>
      <p className="mb-3 flex items-center gap-2 text-xs font-semibold text-glutify-ink-dim"><ShieldCheck size={16} className="shrink-0" aria-hidden="true" /> Your photo stays on this device.</p>
      <div className="grid grid-cols-2 gap-2">
        <input type="file" accept="image/*" capture="environment" onChange={handleFile} className="peer/camera sr-only" id="label-camera-input" />
        <label htmlFor="label-camera-input" className="flex min-h-[94px] cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-glutify-line bg-glutify-panel-2 p-3 text-center text-[13px] font-bold hover:border-glutify-lime-deep peer-focus-visible/camera:ring-2 peer-focus-visible/camera:ring-[#657b08]">
          <Camera className="h-5 w-5" aria-hidden="true" /> Take a photo
        </label>
        <input type="file" accept="image/*" onChange={handleFile} className="peer/upload sr-only" id="label-photo-input" />
        <label htmlFor="label-photo-input" className="flex min-h-[94px] cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-glutify-line bg-glutify-panel-2 p-3 text-center text-[13px] font-bold hover:border-glutify-lime-deep peer-focus-visible/upload:ring-2 peer-focus-visible/upload:ring-[#657b08]">
          <Upload className="h-5 w-5" aria-hidden="true" /> Upload photo
        </label>
      </div>
      {previewUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={previewUrl} alt="Ingredients label preview" className="mt-3 max-h-[280px] w-full rounded-2xl bg-glutify-panel-2 object-contain" />
      )}
      {file && <button onClick={readLabel} disabled={loading}
        className="mt-3 w-full rounded-full bg-glutify-ink py-4 text-[14.5px] font-extrabold text-glutify-lime disabled:opacity-40">
        {loading ? "Reading…" : "Read label"}
      </button>}
      {loading && <button onClick={cancelRead} className="mt-2 w-full rounded-xl border border-glutify-line py-3 text-sm font-bold">Cancel reading</button>}
      {file && !loading && reviewText === null && <button onClick={() => { setReviewText(""); setVerified(false); onReset(); }} className="mt-2 w-full py-2.5 text-sm font-bold underline underline-offset-4">Enter label manually instead</button>}
      <p role="status" className="mt-2.5 min-h-[16px] text-[12.5px] font-semibold text-glutify-ink-dim">{status}</p>
      {reviewText !== null && (
        <div className="mt-4 space-y-3">
          <label htmlFor="review-photo-text" className="text-sm font-bold">Review and correct label text</label>
          <textarea id="review-photo-text" className="min-h-[140px] w-full rounded-2xl border border-glutify-line bg-glutify-panel-2 p-3 text-base" value={reviewText}
            onChange={e => { setReviewText(e.target.value); setVerified(false); onReset(); }} />
          {reviewText.length > MAX_INGREDIENT_CHARS && <p role="alert" className="text-xs font-semibold text-[#855500]">Label text exceeds 12,000 characters. Review and correct it before checking.</p>}
          <label className="flex min-h-11 items-start gap-2 text-xs leading-relaxed">
            <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-[#657b08]" checked={verified} onChange={e => { setVerified(e.target.checked); onReset(); }} />
            I compared this text to the entire physical ingredients list and any allergen or precautionary statements.
          </label>
          <button onClick={checkReviewedText} disabled={!verified || !reviewText.trim() || reviewText.length > MAX_INGREDIENT_CHARS} className="w-full rounded-full bg-glutify-ink py-4 text-sm font-bold text-glutify-lime disabled:opacity-40">Check reviewed text</button>
        </div>
      )}
    </div>
  );
}
