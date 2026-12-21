"use client";

import { useEffect, useRef } from "react";
import { MiniMascot } from "./Mascot";

export default function ConsentModal({ onAck }: { onAck: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog ref={dialogRef} aria-labelledby="consent-title" onCancel={event => event.preventDefault()} className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-[400px] overflow-auto rounded-3xl bg-glutify-panel text-glutify-ink backdrop:bg-glutify-ink/55">
      <div className="w-full max-w-[400px] animate-fade-up rounded-3xl bg-glutify-panel px-6 py-7 text-center">
        <div className="mb-3 flex justify-center">
          <MiniMascot size={56} mood="safe" />
        </div>
        <h3 id="consent-title" className="font-display mb-2.5 text-xl font-extrabold">Before you start</h3>
        <p className="mb-3 text-[13px] leading-relaxed text-glutify-ink-dim">
          Glutify screens ingredient text for potential gluten sources. A result with no matching terms is not proof that a product is gluten-free. Database records and photo recognition can be incomplete or wrong.
        </p>
        <p className="mb-3 text-[13px] font-semibold leading-relaxed text-glutify-ink">
          Always read the real label and, if you have celiac disease or an allergy, follow your
          doctor&apos;s guidance. You use Glutify at your own risk.
        </p>
        <button
          onClick={onAck}
          className="mt-1.5 w-full rounded-full bg-glutify-ink py-4 text-[14.5px] font-extrabold tracking-tight text-glutify-lime transition active:scale-[0.98]"
        >
          I understand
        </button>
      </div>
    </dialog>
  );
}
