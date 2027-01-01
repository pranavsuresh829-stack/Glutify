"use client";

import { useEffect, useRef } from "react";
import { ScanBarcode, Camera, AlignLeft, ShieldCheck, X } from "lucide-react";
import { MiniMascot } from "./Mascot";

const METHODS = [
  { icon: ScanBarcode, title: "Scan a barcode", text: "Look up a packaged product." },
  { icon: Camera, title: "Photograph a label", text: "Review extracted ingredient text on your device." },
  { icon: AlignLeft, title: "Paste ingredients", text: "Check the full list and allergen statements." },
];

export default function ConsentModal({ required, onAck, onClose }: {
  required: boolean;
  onAck: (example?: boolean) => void;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    dialog?.querySelector<HTMLElement>("#consent-title")?.focus({ preventScroll: true });
    if (dialog) dialog.scrollTop = 0;
    return () => dialog?.close();
  }, []);

  return (
    <dialog ref={dialogRef} aria-labelledby="consent-title" onCancel={event => { event.preventDefault(); if (!required) onClose(); }} className="m-auto max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] max-w-[440px] overflow-auto rounded-[25px] bg-glutify-panel text-glutify-ink backdrop:bg-glutify-ink/55">
      <div className="p-4 min-[360px]:p-6">
        <div className="mb-3 flex items-center gap-3 sm:mb-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-glutify-lime-soft"><MiniMascot size={50} mood="idle" /></div>
          <div className="min-w-0 flex-1">
            <h2 id="consent-title" tabIndex={-1} className="focus:outline-none font-display text-[21px] min-[360px]:text-[23px] font-extrabold leading-tight tracking-tight">{required ? "Welcome to Glutify Beta" : "How Glutify works"}</h2>
            <p className="mt-1 text-xs text-glutify-ink-dim">Free to use. No account needed.</p>
          </div>
          {!required && <button type="button" onClick={onClose} aria-label="Close help" className="flex min-h-11 min-w-11 items-center justify-center rounded-full hover:bg-glutify-panel-2"><X size={19} aria-hidden="true" /></button>}
        </div>
        <div className="space-y-2.5 border-y border-glutify-line py-3 min-[360px]:space-y-3 min-[360px]:py-4">
          {METHODS.map(m => (
            <div key={m.title} className="flex items-start gap-3">
              <m.icon size={21} strokeWidth={1.8} aria-hidden="true" className="mt-0.5 shrink-0 text-[#687e00]" />
              <div><p className="text-sm font-bold">{m.title}</p><p className="mt-0.5 text-xs leading-relaxed text-glutify-ink-dim">{m.text}</p></div>
            </div>
          ))}
        </div>
        <div className="mt-3 rounded-xl bg-glutify-panel-2 p-3 text-xs leading-relaxed min-[360px]:mt-4">
          <p className="mb-1.5 flex items-center gap-2 font-bold"><ShieldCheck size={17} aria-hidden="true" className="shrink-0" /> Always check the real label.</p>
          <p>Glutify Beta flags possible gluten-related terms only, not other food allergens. It has not been clinically validated. Database and photo recognition errors are possible. Never use a Glutify result to decide if food is safe to eat; check the full package label and follow qualified medical guidance.</p>
        </div>
        <button onClick={() => onAck()} className="mt-3 min-h-[50px] min-[360px]:mt-4 w-full rounded-xl bg-glutify-ink px-4 py-3 text-sm font-extrabold text-glutify-lime hover:bg-[#29291b]">{required ? "I understand" : "Back to Glutify"}</button>
        <button onClick={() => onAck(true)} className="mt-1.5 min-h-11 w-full rounded-xl px-2 text-xs font-bold underline underline-offset-4">{required ? "I understand — try a sample label" : "Try a sample label"}</button>
      </div>
    </dialog>
  );
}
