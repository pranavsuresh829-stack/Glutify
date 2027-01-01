import { canonicalGtin } from "./barcodeScan";

/** Only load the provider's own HTTPS front photo, for the same product code. */
export function trustedOffImage(value: unknown, barcode: string): string | undefined {
  if (typeof value !== "string" || value.length > 512) return;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.hostname !== "images.openfoodfacts.org" ||
        url.username || url.password || url.port || url.search || url.hash) return;
    const match = /^\/images\/products\/((?:\d+\/)+)front(?:_[a-z]{2,3})?\.\d+\.\d+\.jpg$/i.exec(url.pathname);
    if (!match) return;
    const code = match[1].replace(/\//g, "");
    if (!canonicalGtin(code) || canonicalGtin(code) !== canonicalGtin(barcode)) return;
    return url.href;
  } catch { return; }
}
