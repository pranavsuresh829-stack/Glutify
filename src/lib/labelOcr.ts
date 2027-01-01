import type { Worker } from "tesseract.js";

const ASSET_ROOT = "/ocr/v7";
const TIMEOUT_MS = 90_000;

/** OCR runs entirely within the browser, including its worker. Never upload the photo. */
export async function readLabelImage(
  file: File,
  signal: AbortSignal,
  onProgress: (status: string) => void,
): Promise<{ text: string; confidence: number }> {
  if (signal.aborted) throw new DOMException("Cancelled", "AbortError");
  let worker: Worker | undefined;
  let active = true;
  let abort = () => {};
  let rejectFailure: (error: unknown) => void = () => {};
  const interrupted = new Promise<never>((_, reject) => {
    rejectFailure = reject;
    abort = () => reject(new DOMException("Cancelled", "AbortError"));
    signal.addEventListener("abort", abort, { once: true });
  });
  const timer = setTimeout(() => rejectFailure(new Error("OCR timed out")), TIMEOUT_MS);
  try {
    const task = async () => {
      const { createWorker, OEM, PSM } = await import("tesseract.js");
      if (!active || signal.aborted) throw new DOMException("Cancelled", "AbortError");
      // Versioned same-origin assets eliminate CDN dependency and third-party worker scripts.
      const created = await createWorker("eng+fra", OEM.LSTM_ONLY, {
        workerPath: ASSET_ROOT + "/worker.min.js",
        corePath: ASSET_ROOT,
        langPath: ASSET_ROOT,
        workerBlobURL: false,
        gzip: true,
        logger: m => {
          if (!active || signal.aborted) return;
          onProgress(m.status === "recognizing text"
            ? `Reading label… ${Math.round(m.progress * 100)}%`
            : "Preparing on-device label reader…");
        },
        errorHandler: () => rejectFailure(new Error("OCR engine error")),
      });
      if (!active || signal.aborted) {
        await created.terminate();
        throw new DOMException("Cancelled", "AbortError");
      }
      worker = created;
      await created.setParameters({ tessedit_pageseg_mode: PSM.AUTO });
      const { data } = await created.recognize(file);
      return { text: data.text.trim(), confidence: data.confidence };
    };
    return await Promise.race([task(), interrupted]);
  } finally {
    active = false;
    clearTimeout(timer);
    signal.removeEventListener("abort", abort);
    if (worker) await worker.terminate().catch(() => {});
  }
}
