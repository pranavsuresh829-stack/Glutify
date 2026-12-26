import type { FoodSpot, SpotStatus } from "./types";

export const SPOTS_KEY = "glutify:spots";
export const SPOT_LIMIT = 250;
export const SPOT_FIELDS = { name: 100, city: 100, note: 800 } as const;
export const SPOT_STATUS = { unspecified: "Not set", planned: "Want to try", visited: "Visited" } as const;
export type SpotDraft = Pick<FoodSpot, "name" | "city" | "note" | "status">;
export type SpotFilter = "all" | SpotStatus;
type SpotStorage = Pick<Storage, "getItem" | "setItem">;
type SpotResult = { ok: true; spots: FoodSpot[] } | { ok: false; message: string };

export const MAP_CATEGORIES = {
  restaurants: { label: "Restaurants", query: "gluten-free restaurants" },
  bakeries: { label: "Bakeries", query: "gluten-free bakeries" },
  groceries: { label: "Groceries", query: "gluten-free grocery stores" },
} as const;
export type MapCategory = keyof typeof MAP_CATEGORIES;

const normalize = (value: string) => value.trim().replace(/\s+/g, " ").toLowerCase();

function readSpots(storage: SpotStorage): FoodSpot[] {
  const raw = storage.getItem(SPOTS_KEY);
  if (raw === null) return [];
  const list: unknown = JSON.parse(raw);
  if (!Array.isArray(list)) throw new Error("Invalid saved spots");
  const ids = new Set<string>();
  return list.map((entry: unknown) => {
    if (typeof entry !== "object" || entry === null) throw new Error("Invalid spot");
    const row = entry as Record<string, unknown>;
    if (typeof row.id !== "string" || !row.id || ids.has(row.id) ||
        typeof row.name !== "string" || typeof row.city !== "string" || typeof row.note !== "string" ||
        typeof row.addedAt !== "number" || !Number.isFinite(row.addedAt)) throw new Error("Invalid saved spot");
    ids.add(row.id);
    // Earlier versions only stored name, city, note and addedAt. Preserve that data.
    return {
      id: row.id, name: row.name, city: row.city, note: row.note, addedAt: row.addedAt,
      updatedAt: typeof row.updatedAt === "number" && Number.isFinite(row.updatedAt) ? row.updatedAt : row.addedAt,
      status: row.status === "visited" ? "visited" as const : row.status === "planned" ? "planned" as const : "unspecified" as const,
    };
  }).sort((a, b) => b.updatedAt - a.updatedAt);
}

function browserStorage(): SpotStorage {
  return window.localStorage;
}

export function loadSpots(storage?: SpotStorage): SpotResult {
  try {
    return { ok: true, spots: readSpots(storage ?? browserStorage()) };
  } catch {
    return { ok: false, message: "Your saved spots could not be read. Check your browser storage settings; Glutify will not overwrite unreadable data." };
  }
}

function validateDraft(draft: SpotDraft): SpotDraft | string {
  const name = draft.name.trim();
  const city = draft.city.trim();
  const note = draft.note.trim();
  if (!name || !city) return "Enter a place name and city or neighborhood.";
  if (name.length > SPOT_FIELDS.name || city.length > SPOT_FIELDS.city || note.length > SPOT_FIELDS.note) {
    return "The name, city or notes are too long. Shorten them before saving.";
  }
  if (draft.status !== "unspecified" && draft.status !== "planned" && draft.status !== "visited") return "Choose a visit status.";
  return { name, city, note, status: draft.status };
}

function makeId() {
  return typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function saveSpot(draft: SpotDraft, editId?: string, storage?: SpotStorage): SpotResult {
  const cleaned = validateDraft(draft);
  if (typeof cleaned === "string") return { ok: false, message: cleaned };
  try {
    const target = storage ?? browserStorage();
    const current = readSpots(target);
    const existing = editId ? current.find(spot => spot.id === editId) : undefined;
    if (editId && !existing) return { ok: false, message: "This spot is no longer in your list. Refresh and try again." };
    if (!editId && current.length >= SPOT_LIMIT) return { ok: false, message: "Your saved list is full. Remove an old spot before adding another." };
    if (current.some(spot => spot.id !== editId &&
      normalize(spot.name) === normalize(cleaned.name) && normalize(spot.city) === normalize(cleaned.city))) {
      return { ok: false, message: "A spot with that name and city is already saved." };
    }
    const now = Date.now();
    const spot: FoodSpot = { ...cleaned, id: existing?.id ?? makeId(), addedAt: existing?.addedAt ?? now, updatedAt: now };
    const spots = [spot, ...current.filter(entry => entry.id !== spot.id)];
    target.setItem(SPOTS_KEY, JSON.stringify(spots));
    return { ok: true, spots };
  } catch {
    return { ok: false, message: "Could not save this spot on your device. Your existing data was not replaced." };
  }
}

export function removeSpot(id: string, storage?: SpotStorage): SpotResult {
  try {
    const target = storage ?? browserStorage();
    const current = readSpots(target);
    const spots = current.filter(spot => spot.id !== id);
    if (spots.length === current.length) return { ok: false, message: "This spot is no longer in your list." };
    target.setItem(SPOTS_KEY, JSON.stringify(spots));
    return { ok: true, spots };
  } catch {
    return { ok: false, message: "Could not remove the spot. Your existing data was not replaced." };
  }
}

export function filterSpots(spots: FoodSpot[], query: string, status: SpotFilter): FoodSpot[] {
  const q = normalize(query);
  return spots.filter(spot => (status === "all" || spot.status === status) &&
    (!q || normalize(`${spot.name} ${spot.city} ${spot.note}`).includes(q)));
}

// Link-out only: no geolocation, autosuggest, API key or requests as the user types.
function mapsUrl(query: string): string {
  const url = new URL("https://www.google.com/maps/search/");
  url.searchParams.set("api", "1");
  url.searchParams.set("query", query);
  return url.toString();
}

export function discoveryMapsUrl(city: string, category: MapCategory): string | null {
  const area = city.trim();
  if (!area || area.length > SPOT_FIELDS.city) return null;
  return mapsUrl(`${MAP_CATEGORIES[category].query} in ${area}`);
}

export function savedSpotMapsUrl(spot: Pick<FoodSpot, "name" | "city">): string {
  // Never include the user's private notes or status.
  return mapsUrl(`${spot.name}, ${spot.city}`);
}
