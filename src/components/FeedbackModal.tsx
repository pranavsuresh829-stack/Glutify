"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import FeedbackCaptcha from "./FeedbackCaptcha";

import { CheckCircle2, X } from "lucide-react";
import { EMAIL_LIMIT, FEEDBACK_CATEGORIES, FEEDBACK_LIMIT, feedbackConfigured, feedbackPayload, submitFeedback, type FeedbackCategory } from "../lib/feedback";

export default function FeedbackModal({ onClose, initialCategory = "other" }: { onClose: () => void; initialCategory?: FeedbackCategory }) {
  const [category, setCategory] = useState<FeedbackCategory>(initialCategory);
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [honeypot, setHoneypot] = useState(false);
  const [error, setError] = useState("");
  const [captchaToken, setCaptchaToken] = useState("");
  const [captchaReset, setCaptchaReset] = useState(0);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const inFlight = useRef(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  async function send(event: FormEvent) {
    event.preventDefault();
    if (inFlight.current || sent) return;
    if (honeypot) { setError("Unable to send feedback. Please try again."); return; }
    const result = feedbackPayload({ category, message, email, captchaToken }, true);
    if (!result.ok) { setError(result.message); return; }
    inFlight.current = true;
    setSending(true);
    setError("");
    const ok = await submitFeedback(result.payload);
    setCaptchaToken("");
    setCaptchaReset(v => v + 1);
    inFlight.current = false;
    setSending(false);
    if (ok) {
      setSent(true);
      setMessage("");
      setEmail("");
    } else {
      setError("We couldn't confirm delivery. Your message is still here. Check your connection before trying again.");
    }
  }

  const control = "w-full rounded-xl border border-glutify-line bg-glutify-panel-2 px-3 py-3 text-base text-glutify-ink focus:border-glutify-lime-deep";
  const close = () => { if (!inFlight.current) onClose(); };

  return (
    <dialog ref={dialogRef} aria-labelledby="feedback-title" onCancel={event => { event.preventDefault(); close(); }} className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-[500px] overflow-auto rounded-3xl bg-glutify-panel text-glutify-ink backdrop:bg-glutify-ink/50">
      <div className="p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <h2 id="feedback-title" className="font-display text-xl font-extrabold">{sent ? "Feedback sent" : "Send feedback"}</h2>
          <button type="button" onClick={close} disabled={sending} aria-label="Close feedback" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl hover:bg-glutify-panel-2 disabled:opacity-40"><X size={20} aria-hidden="true" /></button>
        </div>
        {sent ? (
          <div className="mt-3 space-y-4">
            <div role="status" className="flex items-start gap-3 rounded-2xl bg-glutify-lime-soft p-4"><CheckCircle2 size={22} className="shrink-0" aria-hidden="true" /><p className="text-sm leading-relaxed">Thanks for helping improve Glutify. Your message was accepted by our feedback service.</p></div>
            <button type="button" onClick={close} className="min-h-11 w-full rounded-xl bg-glutify-ink px-4 py-3 text-sm font-bold text-glutify-lime">Done</button>
          </div>
        ) : (
          <form onSubmit={send} noValidate className="mt-2 space-y-3">
            <p className="text-sm leading-relaxed text-glutify-ink-dim">Found something wrong or have an idea? Tell us what happened.</p>
            <fieldset disabled={sending} className="space-y-3 disabled:opacity-70">
              <div><label htmlFor="feedback-category" className="mb-1 block text-xs font-bold">Category</label>
                <select id="feedback-category" value={category} onChange={e => setCategory(e.target.value as FeedbackCategory)} className={control}>
                  {(Object.keys(FEEDBACK_CATEGORIES) as FeedbackCategory[]).map(key => <option key={key} value={key}>{FEEDBACK_CATEGORIES[key]}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="feedback-message" className="mb-1 block text-xs font-bold">Feedback message</label>
                <textarea id="feedback-message" value={message} onChange={e => setMessage(e.target.value)} rows={4} maxLength={FEEDBACK_LIMIT} required aria-describedby="feedback-count" placeholder="What were you trying to do?" className={control + " min-h-[110px] resize-y"} />
                <p id="feedback-count" className="mt-1 text-right text-[11px] text-glutify-ink-dim">{message.length}/{FEEDBACK_LIMIT}</p>
              </div>
              <div>
                <label htmlFor="feedback-email" className="mb-1 block text-xs font-bold">Your email (optional)</label>
                <input id="feedback-email" type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} maxLength={EMAIL_LIMIT} placeholder="Only if you want a reply" className={control} />
              </div>
              <label className="hidden" aria-hidden="true"><input type="checkbox" name="botcheck" checked={honeypot} onChange={e => setHoneypot(e.target.checked)} tabIndex={-1} autoComplete="off" /> Leave blank</label>
            </fieldset>
            {feedbackConfigured ? <FeedbackCaptcha onToken={setCaptchaToken} resetCount={captchaReset} /> : <p role="status" className="text-xs leading-relaxed text-glutify-ink-dim">Feedback is temporarily unavailable while we finish verification. Your draft stays here.</p>}
            <p className="text-xs leading-relaxed text-glutify-ink-dim">Only what you enter here is sent to our feedback service. Don&apos;t include medical or other sensitive information. <Link href="/privacy" className="font-semibold underline underline-offset-2">Privacy policy</Link>.</p>
            {error && <p role="alert" className="rounded-xl bg-glutify-warn-bg p-3 text-xs font-semibold text-[#855500]">{error}</p>}
            {sending && <p role="status" className="text-xs font-medium">Sending feedback…</p>}
            <button type="submit" disabled={!feedbackConfigured || sending || message.trim().length < 5 || !captchaToken} className="min-h-11 w-full rounded-xl bg-glutify-ink px-4 py-3 text-sm font-bold text-glutify-lime disabled:cursor-not-allowed disabled:opacity-40">{sending ? "Sending…" : "Send feedback"}</button>
          </form>
        )}
      </div>
    </dialog>
  );
}
