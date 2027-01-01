export const PUBLIC_URL = "https://glutify.vercel.app/";
export const SITE_TITLE = "Gluten Ingredient Checker & Barcode Scanner | Glutify Beta";
export const SITE_DESCRIPTION = "Check food barcodes, read label photos, or paste ingredients to review potential gluten sources. Explore Canadian food recalls and save dining spots. Free informational beta, no account needed.";
export const SHARE_TEXT = "Explore Glutify Beta, a free informational gluten ingredient checker. Always verify the physical label. No account needed.";
export const SHARE_IMAGE_ALT = "Glutify — Gluten label checks, made simpler. Barcode, label photo and ingredients. Glootie, the Glutify mascot.";
export const SOCIAL_IMAGE = { url: "/opengraph-image.png?v=1.8", width: 1200, height: 630, alt: SHARE_IMAGE_ALT };
export const PUBLIC_PAGES = ["/", "/about"] as const;

export function deploymentMetadata(env: string | undefined, host?: string) {
  const indexable = env === "production";
  // Preview cards should reference the actual preview asset, but canonicals and shares
  // always point to the public site. Only accept Vercel's deployment hostname.
  const base = env === "preview" && host && /^[a-z0-9-]+\.vercel\.app$/i.test(host)
    ? new URL("https://" + host) : new URL(PUBLIC_URL);
  return { indexable, base };
}

export function publicPage(path: "/" | "/about" | "/privacy") {
  return new URL(path, PUBLIC_URL).href;
}
