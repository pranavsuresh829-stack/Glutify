export type Verdict = "clear" | "warn" | "bad" | "unknown";

export interface Flag {
  label: string;
  tag: "definite" | "check" | "trace";
}

export interface AnalyzeResult {
  definite: string[];
  check: string[];
  trace: string[];
}

export interface CheckResult {
  verdict: Verdict;
  title: string;
  subtitle: string;
  flags: Flag[];
  productName?: string;
  rawText?: string;
  source?: "Open Food Facts" | "USDA FoodData Central" | "Your ingredient text" | "Reviewed photo text";
  barcode?: string;
  recordUpdatedAt?: number;
  brand?: string;
  productImage?: string;
  sourceRecordId?: number;
  recordMarket?: string;
  sourceNote?: string;
}

export interface ScanHistoryEntry {
  id: string;
  name: string;
  verdict: Verdict;
  when: number;
  saved: boolean;
  version?: number;
}

export type SpotStatus = "unspecified" | "planned" | "visited";

export interface FoodSpot {
  id: string;
  name: string;
  city: string;
  note: string;
  addedAt: number;
  updatedAt: number;
  status: SpotStatus;
}
