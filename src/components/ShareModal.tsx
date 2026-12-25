"use client";

import { useEffect, useRef, useState } from "react";
import { Copy, Share2, X } from "lucide-react";
import { PUBLIC_URL, SHARE_TEXT } from "../lib/site";

export default function ShareModal({ onClose }: { onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [nativeShare] = useState(() => typeof navigator !== "undefined" && typeof navigator.share === "function");
  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  function selectLink() {
    inputRef.current?.focus();
    inputRef.current?.select();
    setStatus("Select and copy the link manually if needed.");
  }

  async function copyLink() {
    setStatus("");
    try {
      await navigator.clipboard.writeText(PUBLIC_URL);
      setStatus("Link copied!");
    } catch { selectLink(); }
  }

  async function share() {
    setBusy(true);
    setStatus("");
    try { await navigator.share({ title: "Glutify", text: SHARE_TEXT, url: PUBLIC_URL }); }
    catch (error) {
      if (!(error instanceof Error && error.name === "AbortError")) selectLink();
    } finally { setBusy(false); }
  }

  return (
    <dialog ref={dialogRef} aria-labelledby="share-title" onCancel={e => { e.preventDefault(); onClose(); }} className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-[430px] overflow-auto rounded-3xl bg-white text-glutify-ink backdrop:bg-glutify-ink/50">
      <div className="space-y-3 p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <h2 id="share-title" className="font-display text-xl font-extrabold">Share Glutify</h2>
          <button type="button" aria-label="Close sharing" onClick={onClose} className="flex h-11 w-11 items-center justify-center rounded-xl hover:bg-glutify-panel-2"><X size={20} aria-hidden="true" /></button>
        </div>
        <div className="rounded-2xl bg-glutify-lime-soft px-4 py-3">
          <p className="font-display text-base font-extrabold">Gluten label checks, made simpler.</p>
          <p className="mt-1 text-xs leading-relaxed text-[#394012]">Share the public app with a friend. Your checks and saved spots are not included.</p>
        </div>
        <label htmlFor="public-share-link" className="block text-xs font-bold">Public app link</label>
        <input ref={inputRef} id="public-share-link" readOnly value={PUBLIC_URL} onFocus={event => event.target.select()} className="w-full rounded-xl border border-glutify-line bg-glutify-panel-2 px-3 py-3 text-base" />
        {nativeShare && <button type="button" onClick={share} disabled={busy} className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-glutify-ink px-4 py-3 text-sm font-bold text-glutify-lime disabled:opacity-40"><Share2 size={17} aria-hidden="true" /> Share with an app</button>}
        <button type="button" onClick={copyLink} className={`flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold ${nativeShare ? "border border-glutify-line" : "bg-glutify-ink text-glutify-lime"}`}><Copy size={17} aria-hidden="true" /> Copy link</button>
        <p role="status" className="text-xs font-semibold text-glutify-ink-dim">{status}</p>
      </div>
    </dialog>
  );
}
