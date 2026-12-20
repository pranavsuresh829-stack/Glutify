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
  source?: "Open Food Facts" | "Your ingredient text" | "Reviewed photo text";
  barcode?: string;
  recordUpdatedAt?: number;
  brand?: string;
}

export interface ScanHistoryEntry {
  id: string;
  name: string;
  verdict: Verdict;
  when: number;
  saved: boolean;
  version?: number;
}

export interface SafeSpot {
  id: string;
  name: string;
  city: string;
  note: string;
  addedAt: number;
}
