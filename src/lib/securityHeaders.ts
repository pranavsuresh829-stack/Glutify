export function documentCsp(nonce: string, development = false, captcha = false): string {
  const hcaptcha = captcha ? " https://hcaptcha.com https://*.hcaptcha.com" : "";
  return [
    "default-src 'none'",
    // Next hydration requires a per-response nonce; OCR uses WebAssembly, not unrestricted JS eval.
    "script-src 'self' 'nonce-" + nonce + "' 'wasm-unsafe-eval'" + (development ? " 'unsafe-eval'" : "") + hcaptcha,
    "style-src 'self' 'unsafe-inline'" + hcaptcha,
    "img-src 'self' data: blob: https://images.openfoodfacts.org",
    "font-src 'self'",
    "connect-src 'self' https://world.openfoodfacts.org https://api.web3forms.com" + hcaptcha + (development ? " ws://localhost:* ws://127.0.0.1:*" : ""),
    "worker-src 'self' blob:",
    "media-src 'self' blob:",
    "frame-src " + (hcaptcha ? hcaptcha.trim() : "'none'"),
    "frame-ancestors 'none'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "manifest-src 'self'",
  ].join("; ");
}
