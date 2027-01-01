import type { CheckResult } from "./types";
import { trustedOffImage } from "./productImage";
import { boundedResponseText } from "./boundedResponse";
import { analyzeIngredients, buildResult, looksLikeIngredientText, MAX_INGREDIENT_CHARS } from "./glutenCheck";
import { BARCODE_PATTERN, hasValidChecksum, canonicalGtin } from "./barcodeScan";

type OffProduct = Record<string, unknown>;
export interface LookupOutcome { result: CheckResult | null; statusMessage: string }

function cleanText(value: unknown, limit = 200): string {
  return typeof value === "string" ? value.trim().slice(0, limit) : "";
}
function record(value: unknown): value is OffProduct {
  return Boolean(value && typeof value === "object" && !Array.isArray(value));
}
function tagText(tags: unknown): string {
  return (Array.isArray(tags) ? tags : []).filter((t): t is string => typeof t === "string")
    .slice(0, 200).map(t => t.slice(0, 100).replace(/^[a-z]{2}:/i, "").replace(/-/g, " ")).join(", ");
}

/** The OFF API normalizes leading zeroes. Require every supplied product identifier to match. */
export function matchesOffBarcode(data: OffProduct, code: string): boolean {
  const product = data.product;
  if (!record(product)) return false;
  const expected = canonicalGtin(code);
  const supplied = [data.code, product.code].filter(value => value !== undefined && value !== null);
  return Boolean(expected && supplied.length && supplied.every(value => canonicalGtin(value) === expected));
}

export function interpretProduct(product: OffProduct, code: string): CheckResult {
  const rawFields = [product.ingredients_text_en, product.ingredients_text_fr, product.ingredients_text];
  const tooLong = rawFields.some(t => typeof t === "string" && t.length > MAX_INGREDIENT_CHARS);
  const localTexts = [product.ingredients_text_en, product.ingredients_text_fr]
    .filter((t): t is string => typeof t === "string" && Boolean(t.trim())).map(t => t.trim().slice(0, MAX_INGREDIENT_CHARS));
  const generic = cleanText(product.ingredients_text, MAX_INGREDIENT_CHARS);
  const combined = [...new Set([...localTexts, generic].filter(Boolean))].join("\n");
  const rawText = combined.slice(0, MAX_INGREDIENT_CHARS);
  const allergens = tagText(product.allergens_tags);
  const traces = tagText(product.traces_tags);
  const found = analyzeIngredients([rawText, allergens].filter(Boolean).join("\nContains: "));
  if (traces) {
    const traceFound = analyzeIngredients(traces);
    found.trace.push(...[...traceFound.definite, ...traceFound.check, ...traceFound.trace]
      .map(term => "Database precaution: " + term));
    found.trace = [...new Set(found.trace)];
  }
  const languageKnown = localTexts.length > 0 || ["en", "fr"].includes(cleanText(product.lang, 10));
  // Reject malformed provider fields and overly long/truncated data for a no-match result.
  const malformed = rawFields.some(t => t !== undefined && t !== null && typeof t !== "string")
    || [product.allergens_tags, product.traces_tags].some(t => t !== undefined && t !== null &&
      (!Array.isArray(t) || t.length > 200 || t.some(v => typeof v !== "string" || v.length > 100)));
  const incomplete = tooLong || combined.length > MAX_INGREDIENT_CHARS || malformed;
  const completeEnough = !incomplete && languageKnown && (localTexts.length ? localTexts : [generic]).some(looksLikeIngredientText);
  const updated = product.last_modified_t;
  return buildResult(found, {
    productName: cleanText(product.product_name) || code, rawText, source: "Open Food Facts",
    barcode: code, brand: cleanText(product.brands),
    recordUpdatedAt: typeof updated === "number" && Number.isFinite(updated) && updated > 0 && updated <= 253402300799 ? updated : undefined,
    productImage: trustedOffImage(product.image_front_small_url, code) ?? trustedOffImage(product.image_front_url, code),
    incomplete: !completeEnough,
    sourceNote: incomplete ? "The database record contains incomplete, invalid or oversized fields. Check the full physical label." : "Community database records can be outdated, incomplete or from another market. Compare the current physical package, including allergen statements.",
  });
}

async function lookupOpenFoodFacts(code: string, signal?: AbortSignal): Promise<LookupOutcome> {
  if (!BARCODE_PATTERN.test(code) || !hasValidChecksum(code)) {
    return { result: null, statusMessage: "Check the barcode number and its check digit." };
  }
  const controller = new AbortController();
  const cancel = () => controller.abort();
  if (signal?.aborted) controller.abort();
  signal?.addEventListener("abort", cancel, { once: true });
  const timeout = setTimeout(cancel, 8000);
  const fields = "code,product_name,ingredients_text,ingredients_text_en,ingredients_text_fr,allergens_tags,traces_tags,lang,brands,last_modified_t,image_front_small_url,image_front_url";
  try {
    const res = await fetch(
      `https://world.openfoodfacts.org/api/v2/product/${code}.json?fields=${fields}`,
      { signal: controller.signal }
    );
    if (res.status === 404) return {
      result: null,
      statusMessage: "Product not found. Use the Photo or Text tab to check the physical ingredient label.",
    };
    if (!res.ok) return {
      result: null,
      statusMessage: "Database lookup failed. Try again or use the Photo or Text tab.",
    };
    const data: unknown = JSON.parse(await boundedResponseText(res, 512 * 1024));
    if (record(data) && data.status === 0) return {
      result: null, statusMessage: "Product not found. Use the Photo or Text tab to check the physical ingredient label.",
    };
    if (!record(data) || data.status !== 1 || !record(data.product) || !matchesOffBarcode(data, code)) return {
      result: null,
      statusMessage: "Database returned an invalid or mismatched product record. Check the physical label with Photo or Text.",
    };
    const result = interpretProduct(data.product, code);
    return { result, statusMessage: result.verdict === "unknown" ? "Product found, but there isn't enough ingredient information. Check the physical label." : "" };
  } catch {
    return {
      result: null,
      statusMessage: signal?.aborted ? "" : "The lookup failed or timed out. Try again or use the Photo or Text tab.",
    };
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener("abort", cancel);
  }
}


// Fall back only when the primary record is unavailable or incomplete. Never
// replace an existing warning with a more reassuring result from another source.
export async function lookupBarcode(
  code: string, signal?: AbortSignal, onFallback?: () => void
): Promise<LookupOutcome> {
  if (!BARCODE_PATTERN.test(code) || !hasValidChecksum(code)) {
    return { result: null, statusMessage: "Check the barcode number and its check digit." };
  }
  const primary = await lookupOpenFoodFacts(code, signal);
  if (signal?.aborted || (primary.result && primary.result.verdict !== "unknown")) return primary;
  onFallback?.();
  const controller = new AbortController();
  const cancel = () => controller.abort();
  if (signal?.aborted) controller.abort();
  signal?.addEventListener("abort", cancel, { once: true });
  const timeout = setTimeout(cancel, 10500);
  try {
    const response = await fetch(`/api/usda?barcode=${encodeURIComponent(code)}`, { signal: controller.signal });
    if (response.status === 429) return { result: primary.result, statusMessage: "Additional database is busy. Try later or check the physical label with Photo or Text." };
    if (!response.ok) return {
      result: primary.result,
      statusMessage: "Additional database unavailable. Check the physical label with Photo or Text.",
    };
    const data = JSON.parse(await boundedResponseText(response, 128 * 1024)) as { status?: string; result?: CheckResult };
    if (data?.status === "found" && data.result?.source === "USDA FoodData Central" && data.result.barcode === code &&
        ["bad", "warn", "unknown"].includes(data.result.verdict) &&
        typeof data.result.title === "string" && typeof data.result.subtitle === "string" &&
        Array.isArray(data.result.flags) && data.result.flags.every(flag => flag && typeof flag.label === "string" && ["definite", "check", "trace"].includes(flag.tag)) &&
        [data.result.productName, data.result.brand, data.result.rawText, data.result.sourceNote, data.result.recordMarket].every(value => value === undefined || typeof value === "string")) {
      return { result: data.result, statusMessage: data.result.verdict === "unknown" ? "Product found, but there isn't enough ingredient information. Check the physical label." : "" };
    }
    if (data.status === "not-found" && !primary.result && primary.statusMessage.startsWith("Product not found")) {
      return { result: null, statusMessage: "Product not found in either database. Check the physical label with Photo or Text." };
    }
    return primary;
  } catch {
    return primary;
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener("abort", cancel);
  }
}
