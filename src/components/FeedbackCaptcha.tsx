"use client";

import { useEffect, useRef, useState } from "react";

// Public Web3Forms site key documented for the free plan; not a secret.
const SITE_KEY = "50b2fe65-b00b-4b9e-ad62-3ba471098be2";
type CaptchaApi = {
  render: (container: HTMLElement, config: Record<string, unknown>) => string;
  remove: (id: string) => void;
  reset: (id: string) => void;
};
type CaptchaWindow = Window & { hcaptcha?: CaptchaApi; glutifyCaptchaReady?: () => void };
let loading: Promise<CaptchaApi> | undefined;

function loadCaptcha(): Promise<CaptchaApi> {
  const w = window as CaptchaWindow;
  if (w.hcaptcha && !loading) return Promise.resolve(w.hcaptcha);
  if (loading) return loading;
  loading = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    let timer: ReturnType<typeof setTimeout>;
    const fail = () => {
      clearTimeout(timer);
      delete w.glutifyCaptchaReady;
      script.remove();
      reject(new Error("Verification unavailable"));
    };
    w.glutifyCaptchaReady = () => {
      clearTimeout(timer);
      delete w.glutifyCaptchaReady;
      if (w.hcaptcha) resolve(w.hcaptcha);
      else fail();
    };
    script.src = "https://js.hcaptcha.com/1/api.js?render=explicit&recaptchacompat=off&onload=glutifyCaptchaReady";
    script.async = true;
    script.onerror = fail;
    timer = setTimeout(fail, 12000);
    document.head.append(script);
  });
  loading.catch(() => { loading = undefined; });
  return loading;
}

export default function FeedbackCaptcha({ onToken, resetCount }: { onToken: (token: string) => void; resetCount: number }) {
  const target = useRef<HTMLDivElement>(null);
  const challenge = useRef<HTMLDivElement>(null);
  const widget = useRef<{ api: CaptchaApi; id: string } | undefined>(undefined);
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");
  useEffect(() => {
    let active = true;
    loadCaptcha().then(api => {
      if (!active || !target.current || !challenge.current) return;
      const id = api.render(target.current, {
        sitekey: SITE_KEY,
        size: "compact",
        // The native modal is in the browser top layer. Keep the challenge inside
        // it rather than allowing hCaptcha to append a popup behind the dialog.
        "challenge-container": challenge.current,
        callback: (token: string) => { if (active) onToken(token); },
        "expired-callback": () => { if (active) onToken(""); },
        "error-callback": () => { if (active) { onToken(""); setStatus("failed"); } },
        "chalexpired-callback": () => { if (active) onToken(""); },
      });
      widget.current = { api, id };
      setStatus("ready");
    }).catch(() => { if (active) { onToken(""); setStatus("failed"); } });
    return () => {
      active = false;
      const current = widget.current;
      widget.current = undefined;
      if (current) { try { current.api.remove(current.id); } catch { /* widget already closed */ } }
    };
  }, [attempt, onToken]);
  useEffect(() => {
    if (resetCount > 0 && widget.current) {
      try { widget.current.api.reset(widget.current.id); } catch { /* can retry widget */ }
    }
  }, [resetCount]);
  return <div className="space-y-2">
    {status === "loading" && <p role="status" className="text-xs">Loading spam protection…</p>}
    <div ref={target} aria-label="Feedback spam protection" />
    <div ref={challenge} className="-mx-4 sm:-mx-5 overflow-x-auto" />
    {status === "failed" && <div role="alert" className="text-xs text-glutify-ink-dim">
      Verification is unavailable. Your message is still here.
      <button type="button" className="block min-h-11 font-bold underline" onClick={() => { onToken(""); setStatus("loading"); setAttempt(v => v + 1); }}>Retry verification</button>
    </div>}
  </div>;
}
