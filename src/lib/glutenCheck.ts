import type { AnalyzeResult, CheckResult, Flag } from "./types";

// English and French label terms. This is a screening tool, not certification.
// References: https://celiac.ca/resources/food-labelling/
// https://inspection.canada.ca/fr/etiquetage-aliment/etiquetage/consommateurs/allergenes
export const MAX_INGREDIENT_CHARS = 12_000;

export const DEFINITE = [
  "gluten", "wheat", "wheat flour", "wheat starch", "wheat bran", "wheat germ",
  "whole wheat", "barley", "barley malt", "rye", "malt", "malt extract",
  "malt syrup", "malt flavoring", "malt flavouring", "malt vinegar",
  "spelt", "kamut", "farro", "farina", "durum", "semolina", "triticale",
  "seitan", "graham flour", "bulgur", "couscous", "einkorn", "emmer",
  "freekeh", "matzo", "matzo meal", "panko", "udon", "wheat protein",
  "hydrolyzed wheat protein", "vital wheat gluten",
  "blé", "farine de blé", "amidon de blé", "son de blé", "germe de blé",
  "orge", "seigle", "épeautre", "blé dur", "semoule de blé", "boulgour",
  "engrain", "amidonnier", "protéine de blé", "protéines de blé",
  "wheats", "blés", "orges", "seigles", "épeautres", "triticales",
  "wheat gluten",
];

export const CHECK = [
  "oat", "oats", "oatmeal", "oat flour", "oat bran", "avoine", "farine d'avoine", "son d'avoine",
  "malted", "malté", "maltée", "maltés", "maltées", "atta", "maida", "suji", "sooji", "rava", "orzo",
  "brewer's yeast", "brewers yeast", "levure de bière",
  "modified food starch", "natural flavoring", "natural flavouring", "natural flavor",
  "natural flavour", "caramel color", "caramel colour", "dextrin", "maltodextrin",
  "soy sauce", "hydrolyzed vegetable protein", "hydrolyzed plant protein", "yeast extract",
  "starch", "flavoring", "flavouring", "vegetable protein", "modified starch",
  "stabilizer", "emulsifier", "amidon", "amidon modifié", "arôme naturel",
  "arômes naturels", "dextrine", "maltodextrine", "sauce soja", "extrait de levure",
];

export const TRACE_PHRASES = [
  "may contain", "may contain traces", "traces of", "trace of",
  "processed in a facility", "processed on shared equipment",
  "manufactured in a facility", "made in a facility", "shared equipment",
  "peut contenir", "peuvent contenir", "traces de", "trace de",
  "fabriqué dans", "fabriqué sur", "équipement partagé",
];

function normalize(value: string): string {
  return value.toLowerCase().normalize("NFKD").replace(/\p{M}/gu, "").replace(/[\u00ad\u200b-\u200d\u2060\ufeff]/g, "")
    .replace(/[‘’]/g, "'").replace(/[‐‑‒–—]/g, "-").replace(/\r\n?/g, "\n")
    .replace(/[^\S\n]+/g, " ");
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function termPattern(term: string): string {
  return "\\b" + escapeRegex(normalize(term)).replace(/ /g, "[\\s-]+") + "\\b";
}

// Static patterns are compiled once, rather than repeatedly during each check.
const TERM_PATTERNS = new Map([...DEFINITE, ...CHECK].map(term => [term, new RegExp(termPattern(term), "i")]));
function matchesTerm(text: string, term: string): boolean {
  return TERM_PATTERNS.get(term)?.test(text) ?? false;
}
function findMatches(text: string, terms: string[]): string[] {
  return terms.filter(term => matchesTerm(text, term));
}

function dedupe(terms: string[]): string[] {
  const sorted = [...new Set(terms)].sort((a, b) => b.length - a.length);
  return sorted.filter((term, index) => !sorted.slice(0, index).some(other =>
    matchesTerm(normalize(other), term)
  ));
}

// Remove only explicit free-from claims, not unrelated words or "may contain"
// clauses. A free-from claim never overrides a detected ingredient.
const FREE_CLAIM_PATTERNS = [...DEFINITE, ...CHECK].sort((a, b) => b.length - a.length)
  .flatMap(term => {
    const pattern = termPattern(term);
    return [new RegExp(pattern + "[\\s-]+free\\b", "gi"), new RegExp("\\bsans[\\s-]+" + pattern, "gi")];
  });
function stripFreeClaims(text: string): string {
  for (const pattern of FREE_CLAIM_PATTERNS) text = text.replace(pattern, " ");
  return text.replace(/\bfree\s+from\s+gluten\b/gi, " ");
}

// Warn on precautionary clauses. Stop at a sentence/newline or a new explicit
// ingredients/contains declaration; never treat the latter as a trace.
const TRACE_START = new RegExp(
  TRACE_PHRASES.map(termPattern).sort((a, b) => b.length - a.length).join("|"), "gi"
);
const CLAUSE_END = /[.!?;\n]|\b(?:ingredients?|contains?|contient)\b(?:\s*:|\s+)/i;
const FACILITY_CLAUSE_END = /[.!?;\n]|\b(?:ingredients?|contains?|contient)\s*:/i;

export function analyzeIngredients(rawText: string): AnalyzeResult {
  const normalized = normalize(rawText);
  const trace: string[] = [];
  let direct = "";
  let cursor = 0;
  for (const match of normalized.matchAll(TRACE_START)) {
    const start = match.index ?? 0;
    if (start < cursor) continue;
    direct += normalized.slice(cursor, start) + " ";
    const after = normalized.slice(start + match[0].length);
    const endMatch = after.match(/facility|equipment|fabrique|equipement/.test(match[0]) ? FACILITY_CLAUSE_END : CLAUSE_END);
    const end = endMatch?.index === undefined ? normalized.length : start + match[0].length + endMatch.index;
    const clause = normalized.slice(start, end);
    const terms = dedupe([...findMatches(clause, DEFINITE), ...findMatches(clause, CHECK)]);
    // Generic facility wording is uncertain even when no specific grain is named.
    if (terms.length) trace.push(...terms.map(term => "Precautionary: " + term));
    else if (/facility|equipment|fabrique|equipement/.test(clause)) trace.push("Facility or equipment warning");
    cursor = end;
  }
  direct += normalized.slice(cursor);
  direct = stripFreeClaims(direct);
  const definite = dedupe(findMatches(direct, DEFINITE));
  const check = dedupe(findMatches(direct, CHECK)).filter(term =>
    !definite.some(d => matchesTerm(normalize(d), term))
  );
  return { definite, check, trace: [...new Set(trace)] };
}

export function buildResult(
  found: AnalyzeResult,
  opts: Omit<Partial<CheckResult>, "verdict" | "title" | "subtitle" | "flags"> & { incomplete?: boolean } = {}
): CheckResult {
  const { incomplete, ...details } = opts;
  const flags: Flag[] = [
    ...found.definite.map(label => ({ label, tag: "definite" as const })),
    ...found.check.map(label => ({ label, tag: "check" as const })),
    ...found.trace.map(label => ({ label, tag: "trace" as const })),
  ];
  if (found.definite.length) return {
    ...details, flags, verdict: "bad",
    title: "Gluten-source term detected",
    subtitle: "One or more gluten-source terms appear in the supplied information.",
  };
  if (flags.length) return {
    ...details, flags, verdict: "warn",
    title: "Check closer",
    subtitle: found.trace.length
      ? "Precautionary wording was found; cross-contact may be possible. Do not treat this as a safety clearance."
      : "Possible gluten-source terms were found. Check the full label and ask the manufacturer if uncertain.",
  };
  if (incomplete || !details.rawText?.trim()) return {
    ...details, flags, verdict: "unknown",
    title: "Unable to determine",
    subtitle: "There is not enough ingredient information to assess this item.",
  };
  return {
    ...details, flags, verdict: "clear",
    title: "No matching terms",
    subtitle: "No matching English/French terms in the supplied text. This does not confirm the food is gluten-free or safe for allergies.",
  };
}

// Require plausible ingredient text for a no-match result. Even when this
// passes, Glutify cannot verify completeness, cross-contact, or the product.
export function looksLikeIngredientText(text: string): boolean {
  if (text.length > MAX_INGREDIENT_CHARS) return false;
  const normalized = normalize(text).trim();
  if (!normalized || !/[,;\n]|\bingredients?\b\s*:/.test(normalized)) return false;
  // A precautionary statement or a Contains line alone is not an ingredient list.
  // Explicitly incomplete, truncated, or referral-only label text cannot support a no-match result.
  if (/\b(?:not available|unavailable|not provided|not listed|not specified|contact (?:the )?manufacturer|see (?:the )?(?:package|packaging|label)|non disponible|voir (?:l[' ]?)?emballage|liste incomplete)\b|(?:\.{3,}|…)/i.test(normalized)) return false;
  const beforeStatements = normalized.split(/\b(?:may contain|peut contenir|peuvent contenir|contains?|contient|nutrition facts|valeur nutritive)\b/i)[0];
  const ingredientText = stripFreeClaims(beforeStatements)
    .replace(/\b(?:ingredients?|example ingredients)\b\s*:?/g, "")
    .replace(/\b(?:n\/?a|none|unknown|not available|inconnu|aucun|non disponible|no ingredients|no data|not provided|missing|information unavailable|not listed|unavailable|not specified|not applicable|vegan|vegetarian|organic|certified|sans objet|biologique)\b/g, " ")
    .replace(/\b(?:no|not)\s+\w+\b/g, " ").trim();
  const words = ingredientText.match(/\p{L}{2,}/gu) || [];
  return words.length >= 2;
}

export function checkIngredientsText(
  rawText: string, source: CheckResult["source"] = "Your ingredient text"
): CheckResult {
  if (rawText.length > MAX_INGREDIENT_CHARS) return {
    ...buildResult({ definite: [], check: [], trace: [] }, { source, incomplete: true }),
    subtitle: "The text is too long to check reliably. Enter the complete ingredient and allergen label within 12,000 characters.",
  };
  return buildResult(analyzeIngredients(rawText), {
    rawText: rawText.trim(), source, incomplete: !looksLikeIngredientText(rawText),
  });
}
