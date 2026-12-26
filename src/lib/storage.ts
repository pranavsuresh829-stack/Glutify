import { CheckResult, ScanHistoryEntry } from "./types";

export const HISTORY_KEY = "glutify_history";
const CONSENT_KEY = "glutify_consent_v2";
export const HISTORY_LIMIT = 200;
type HistoryStorage = Pick<Storage, "getItem" | "setItem">;
type HistoryResult = { ok: true; history: ScanHistoryEntry[] } | { ok: false; message: string };
const readError = "Scan history couldn't be read. Check your browser storage settings. Existing data has not been overwritten.";
const writeError = "Couldn't save to this device. Check browser storage or available space.";
const verdicts = new Set(["clear", "unknown", "warn", "bad"]);

function browserStorage(): HistoryStorage { return window.localStorage; }

function readHistory(storage: HistoryStorage): ScanHistoryEntry[] {
  const raw = storage.getItem(HISTORY_KEY);
  if (raw === null) return [];
  const values: unknown = JSON.parse(raw);
  if (!Array.isArray(values)) throw new Error("Invalid history");
  const ids = new Set<string>();
  return values.map(value => {
    if (!value || typeof value !== "object" || typeof value.id !== "string" || !value.id || ids.has(value.id) ||
        typeof value.name !== "string" || typeof value.when !== "number" || !Number.isFinite(value.when) ||
        (value.saved !== undefined && typeof value.saved !== "boolean")) throw new Error("Invalid history entry");
    ids.add(value.id);
    // Unknown/old schemas must not retain a reassuring historical verdict.
    return { id: value.id, name: value.name, when: value.when, saved: value.saved === true,
      version: 2, verdict: value.version === 2 && verdicts.has(value.verdict) ? value.verdict : "unknown" };
  });
}

export function loadHistory(storage?: HistoryStorage): HistoryResult {
  try { return { ok: true, history: readHistory(storage ?? browserStorage()) }; }
  catch { return { ok: false, message: readError }; }
}

function persist(storage: HistoryStorage, history: ScanHistoryEntry[]): HistoryResult {
  try { storage.setItem(HISTORY_KEY, JSON.stringify(history)); return { ok: true, history }; }
  catch { return { ok: false, message: writeError }; }
}

export function saveScan(result: CheckResult, storage?: HistoryStorage): { ok: true; id: string } | { ok: false; message: string } {
  try {
    const target = storage ?? browserStorage();
    const current = loadHistory(target);
    if (!current.ok) return current;
    const id = typeof globalThis.crypto?.randomUUID === "function" ? globalThis.crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    const entry: ScanHistoryEntry = { id, name: result.productName || "Scanned item", verdict: result.verdict, when: Date.now(), saved: false, version: 2 };
    const history = [entry, ...current.history];
    // Keep saved items instead of silently deleting them as new scans arrive.
    while (history.length > HISTORY_LIMIT) {
      let oldestUnsaved = history.length - 1;
      while (oldestUnsaved >= 0 && (history[oldestUnsaved].saved || history[oldestUnsaved].id === id)) oldestUnsaved--;
      if (oldestUnsaved === -1) return { ok: false, message: "History is full of saved items. Remove a saved item to make room for new scans." };
      history.splice(oldestUnsaved, 1);
    }
    const written = persist(target, history);
    return written.ok ? { ok: true, id } : written;
  } catch { return { ok: false, message: writeError }; }
}

export function setHistorySaved(id: string, saved: boolean, storage?: HistoryStorage): HistoryResult {
  try {
    const target = storage ?? browserStorage();
    const current = loadHistory(target);
    if (!current.ok) return current;
    if (!current.history.some(e => e.id === id)) return { ok: false, message: "This scan is no longer in your local history." };
    return persist(target, current.history.map(e => e.id === id ? { ...e, saved } : e));
  } catch { return { ok: false, message: writeError }; }
}

export function clearHistory(storage?: HistoryStorage): HistoryResult {
  try { return persist(storage ?? browserStorage(), []); }
  catch { return { ok: false, message: "Couldn't clear history. Your saved items may still be on this device." }; }
}

export function timeAgo(ts: number): string {
  const diff = Date.now() - ts;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(ts).toLocaleDateString();
}

export const VERDICT_LABEL: Record<ScanHistoryEntry["verdict"], string> = {
  clear: "No matching terms", unknown: "Recheck required", warn: "Check closer", bad: "Source detected",
};

export function hasAckedConsent(): boolean {
  try { return typeof window !== "undefined" && window.localStorage.getItem(CONSENT_KEY) === "true"; }
  catch { return false; }
}
export function ackConsent(): void {
  try { window.localStorage.setItem(CONSENT_KEY, "true"); } catch { /* acknowledgement persists for this session */ }
}
