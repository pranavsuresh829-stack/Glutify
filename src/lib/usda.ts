import type { CheckResult } from "./types";
import { analyzeIngredients, buildResult } from "./glutenCheck";
import { BARCODE_PATTERN, hasValidChecksum } from "./barcodeScan";

interface FdcFood {
  dataType?: unknown;
  gtinUpc?: unknown;
  fdcId?: unknown;
  description?: unknown;
  brandName?: unknown;
  brandOwner?: unknown;
  ingredients?: unknown;
  marketCountry?: unknown;
  publishedDate?: unknown;
  publicationDate?: unknown;
}

function clean(value: unknown, limit = 8000): string {
  return typeof value === "string" ? value.trim().slice(0, limit) : "";
}

/** GTIN representations may be zero-padded, never fuzzily match product names. */
export function canonicalGtin(value: unknown): string | null {
  if (typeof value !== "string" || !BARCODE_PATTERN.test(value) || !hasValidChecksum(value)) return null;
  return value.padStart(14, "0");
}

export function interpretUsdaSearch(data: unknown, code: string): CheckResult | null {
  const gtin = canonicalGtin(code);
  if (!gtin || !data || typeof data !== "object" || !("foods" in data) || !Array.isArray(data.foods)) return null;
  const matches = (data.foods as FdcFood[]).filter(food =>
    food && food.dataType === "Branded" && canonicalGtin(food.gtinUpc) === gtin);
  if (!matches.length) return null;

  // Canadian formulation wins if explicitly identified. Never infer a market from the scanned UPC.
  const canadian = matches.filter(food => clean(food.marketCountry, 100).toLowerCase() === "canada");
  const candidates = canadian.length ? canadian : matches;
  const ingredients = new Set(candidates.map(food => clean(food.ingredients).toLowerCase().replace(/\s+/g, " ")));
  const productNames = new Set(candidates.map(food => clean(food.description, 200).toLowerCase()));
  if (ingredients.size > 1 || productNames.size > 1) {
    return {
      ...buildResult({ definite: [], check: [], trace: [] }, {
        source: "USDA FoodData Central", barcode: code, incomplete: true,
      }),
      subtitle: "Multiple matching database records disagree. Check the actual package.",
      sourceNote: "Matching USDA records have different product names or ingredient text. No formula was selected.",
    };
  }

  const food = candidates[0];
  const rawText = clean(food.ingredients);
  const market = clean(food.marketCountry, 100);
  const date = Date.parse(clean(food.publishedDate || food.publicationDate, 50));
  const id = typeof food.fdcId === "number" && Number.isSafeInteger(food.fdcId) && food.fdcId > 0 ? food.fdcId : undefined;
  // USDA search results do not confirm a complete English/French allergen statement.
  // Positive/precautionary matches are helpful, but absence of terms stays unknown.
  const result = buildResult(analyzeIngredients(rawText), {
    source: "USDA FoodData Central", barcode: code, productName: clean(food.description, 200) || code,
    brand: clean(food.brandName || food.brandOwner, 200), rawText, sourceRecordId: id,
    recordUpdatedAt: Number.isFinite(date) ? Math.floor(date / 1000) : undefined,
    recordMarket: market || "Not specified", incomplete: true,
    sourceNote: (market.toLowerCase() === "canada" ? "Canadian market record." : "The database market is not confirmed as Canada; the local formula may differ.") +
      " USDA ingredient text may omit allergen or precautionary statements. Check the physical label.",
  });
  return result;
}
