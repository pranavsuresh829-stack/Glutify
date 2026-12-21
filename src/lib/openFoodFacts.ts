import type { CheckResult } from "./types";
import { trustedOffImage } from "./productImage";
import { analyzeIngredients, buildResult, looksLikeIngredientText } from "./glutenCheck";
import { BARCODE_PATTERN, hasValidChecksum } from "./barcodeScan";

interface OffProduct {
  product_name?: string;
  ingredients_text?: string;
  ingredients_text_en?: string;
  ingredients_text_fr?: string;
  allergens_tags?: string[];
  traces_tags?: string[];
  lang?: string;
  brands?: string;
  last_modified_t?: number;
  image_front_small_url?: string;
  image_front_url?: string;
}
interface OffResponse { status: number; product?: OffProduct }
export interface LookupOutcome { result: CheckResult | null; statusMessage: string }

function tagText(tags: string[] | undefined): string {
  return (Array.isArray(tags) ? tags : []).filter(t => typeof t === "string")
    .map(t => t.replace(/^[a-z]{2}:/i, "").replace(/-/g, " ")).join(", ");
}

export function interpretProduct(product: OffProduct, code: string): CheckResult {
  const localTexts = [product.ingredients_text_en, product.ingredients_text_fr]
    .filter((t): t is string => typeof t === "string" && Boolean(t.trim()));
  const generic = typeof product.ingredients_text === "string" ? product.ingredients_text.trim() : "";
  const rawText = [...new Set([...localTexts, generic].filter(Boolean))].join("\n");
  const allergens = tagText(product.allergens_tags);
  const traces = tagText(product.traces_tags);
  const found = analyzeIngredients([rawText, allergens].filter(Boolean).join("\nContains: "));
  if (traces) {
    const traceFound = analyzeIngredients(traces);
    found.trace.push(...[...traceFound.definite, ...traceFound.check, ...traceFound.trace]
      .map(term => "Database precaution: " + term));
    found.trace = [...new Set(found.trace)];
  }
  // A product title, blank ingredient data, or allergen fields alone cannot
  // support a negative result. Require plausible English/French text.
  const languageKnown = localTexts.length > 0 || ["en", "fr"].includes(product.lang || "");
  const completeEnough = languageKnown && (localTexts.length ? localTexts : [generic])
    .some(looksLikeIngredientText);
  return buildResult(found, {
    productName: product.product_name || code, rawText, source: "Open Food Facts",
    barcode: code, brand: product.brands,
    recordUpdatedAt: product.last_modified_t,
    productImage: trustedOffImage(product.image_front_small_url, code) ?? trustedOffImage(product.image_front_url, code),
    incomplete: !completeEnough,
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
  const fields = "product_name,ingredients_text,ingredients_text_en,ingredients_text_fr,allergens_tags,traces_tags,lang,brands,last_modified_t,image_front_small_url,image_front_url";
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
    const data: OffResponse = await res.json();
    if (data.status !== 1 || !data.product) return {
      result: null,
      statusMessage: "Product not found. Use the Photo or Text tab to check the physical ingredient label.",
    };
    return { result: interpretProduct(data.product, code), statusMessage: "" };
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
    if (!response.ok) return primary.result ? primary : {
      result: null, statusMessage: "No complete product record available. Check the physical label with Photo or Text.",
    };
    const data = await response.json() as { status?: string; result?: CheckResult };
    if (data.status === "found" && data.result?.source === "USDA FoodData Central" && data.result.barcode === code) {
      return { result: data.result, statusMessage: "" };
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
