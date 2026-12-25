"use client";

import { useState, type FormEvent } from "react";
import { ArrowUpRight, Bookmark, BookOpen, Compass, MapPin, Plus, Search, Pencil, Trash2, Utensils, Croissant, ShoppingBasket, Info, X } from "lucide-react";
import {
  discoveryMapsUrl, filterSpots, loadSpots, MAP_CATEGORIES, removeSpot, saveSpot, savedSpotMapsUrl,
  SPOT_FIELDS, SPOT_STATUS, type MapCategory, type SpotDraft, type SpotFilter,
} from "../lib/spots";
import type { FoodSpot } from "../lib/types";

const inputClass = "w-full min-w-0 rounded-xl border border-glutify-line bg-glutify-panel-2 px-3 py-3 text-base text-glutify-ink placeholder:text-glutify-ink-dim/70 focus:border-glutify-lime-deep";
const primaryClass = "flex min-h-11 items-center justify-center gap-2 rounded-xl bg-glutify-ink px-4 py-3 text-sm font-bold text-glutify-lime disabled:cursor-not-allowed disabled:opacity-40";
const secondaryClass = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-glutify-line bg-glutify-panel px-3 py-2.5 text-sm font-semibold hover:border-glutify-ink";
const categoryIcons = { restaurants: Utensils, bakeries: Croissant, groceries: ShoppingBasket };

function DiningNote() {
  return (
    <div className="mt-4 rounded-xl bg-glutify-panel-2 p-3.5">
      <p className="flex items-center gap-2 text-sm font-bold"><Info size={17} aria-hidden="true" className="shrink-0" /> Check before dining</p>
      <p className="mt-1.5 text-xs leading-relaxed text-glutify-ink-dim">
        Listings and past visits are not proof of gluten-free safety. Ask staff about ingredients,
        preparation and cross-contact each time.
      </p>
      <details className="mt-2.5 text-xs leading-relaxed">
        <summary className="min-h-8 cursor-pointer font-semibold">Questions to ask staff</summary>
        <ul className="ml-4 mt-1 list-disc space-y-1.5 text-glutify-ink-dim">
          <li>How do you prevent gluten cross-contact when preparing meals?</li>
          <li>Are utensils, cooking surfaces and fryers shared with gluten-containing food?</li>
          <li>Can the kitchen confirm the ingredients in sauces, seasonings and dressings?</li>
        </ul>
        <a href="https://celiac.ca/resources/gluten-free-dining-dining-safely/" target="_blank" rel="noreferrer" className="mt-3 inline-flex min-h-11 items-center gap-1.5 font-semibold underline underline-offset-2">Celiac Canada dining guidance <ArrowUpRight size={15} aria-hidden="true" /></a>
      </details>
    </div>
  );
}

function ExploreSpots({ city, setCity, onAdd }: { city: string; setCity: (city: string) => void; onAdd: () => void }) {
  const [category, setCategory] = useState<MapCategory>("restaurants");
  const href = discoveryMapsUrl(city, category);
  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-glutify-lime-soft p-4 sm:p-5">
        <h3 className="font-display text-lg font-extrabold leading-tight tracking-tight">Find gluten-free options</h3>
        <p className="mt-1 text-xs leading-relaxed text-[#394012]">Search a city to explore listings in Google Maps.</p>
        <div className="mt-3 grid grid-cols-3 gap-1.5" role="group" aria-label="Place category">
          {(Object.keys(MAP_CATEGORIES) as MapCategory[]).map(key => {
            const Icon = categoryIcons[key];
            return <button key={key} type="button" onClick={() => setCategory(key)} aria-pressed={category === key}
              className={`flex min-h-[54px] flex-col items-center justify-center gap-1 rounded-xl border px-1 py-2 text-[11px] font-bold min-[360px]:text-xs ${category === key ? "border-glutify-ink bg-glutify-panel text-glutify-ink" : "border-[#c8d97b] text-[#394012] hover:border-glutify-ink"}`}>
              <Icon size={19} strokeWidth={1.8} aria-hidden="true" /> {MAP_CATEGORIES[key].label}
            </button>;
          })}
        </div>
        <label htmlFor="discover-city" className="mt-3 block text-xs font-bold">City or neighborhood</label>
        <div className="relative mt-1.5">
          <MapPin size={19} className="pointer-events-none absolute left-3 top-3.5 text-glutify-ink-dim" aria-hidden="true" />
          <input id="discover-city" value={city} onChange={e => setCity(e.target.value)} maxLength={SPOT_FIELDS.city}
            placeholder="e.g. Waterloo, ON" className={inputClass + " border-[#c8d97b] bg-white pl-10"} />
        </div>
        {href ? (
          <a href={href} target="_blank" rel="noreferrer" className={primaryClass + " mt-3 w-full"}>
            Search Google Maps <ArrowUpRight size={16} aria-hidden="true" />
          </a>
        ) : (
          <button type="button" disabled className={primaryClass + " mt-3 w-full"}>Search Google Maps <ArrowUpRight size={16} aria-hidden="true" /></button>
        )}
        <p className="mt-2.5 text-[11px] leading-relaxed text-[#394012]">Opens an external map search. Glutify does not review or verify the listings.</p>
      </div>

      <div className="divide-y divide-glutify-line overflow-hidden rounded-2xl border border-glutify-line">
        <a href="https://www.findmeglutenfree.com/" target="_blank" rel="noreferrer" className="flex min-h-[70px] items-center gap-3 p-3.5 hover:bg-glutify-panel-2">
          <Compass size={23} strokeWidth={1.7} className="shrink-0 text-glutify-ink-dim" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold">Find Me Gluten Free</p>
            <p className="mt-0.5 text-xs leading-relaxed text-glutify-ink-dim">Explore community dining reviews on their site.</p>
          </div>
          <ArrowUpRight size={17} aria-hidden="true" className="shrink-0" />
        </a>
        <a href="https://celiac.ca/resources/gluten-free-dining-dining-safely/" target="_blank" rel="noreferrer" className="flex min-h-[70px] items-center gap-3 p-3.5 hover:bg-glutify-panel-2">
          <BookOpen size={23} strokeWidth={1.7} className="shrink-0 text-glutify-ink-dim" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold">Celiac Canada dining guide</p>
            <p className="mt-0.5 text-xs leading-relaxed text-glutify-ink-dim">Practical questions and tips for dining out.</p>
          </div>
          <ArrowUpRight size={17} aria-hidden="true" className="shrink-0" />
        </a>
      </div>
      <button type="button" onClick={onAdd} className={secondaryClass + " w-full"}><Plus size={18} aria-hidden="true" /> Add a place to my list</button>
    </div>
  );
}

function SpotForm({ initial, editing, onSave, onCancel, error }: {
  initial: SpotDraft; editing: boolean; onSave: (draft: SpotDraft) => void;
  onCancel: () => void; error: string;
}) {
  const [draft, setDraft] = useState(initial);
  function submit(event: FormEvent) { event.preventDefault(); onSave(draft); }
  return (
    <form onSubmit={submit} aria-label={editing ? "Edit spot" : "Add spot"} className="space-y-3 rounded-2xl border border-glutify-line p-3.5 sm:p-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-display text-lg font-extrabold tracking-tight">{editing ? "Edit spot" : "Add a spot"}</h3>
        <button type="button" onClick={onCancel} aria-label="Close spot form" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl hover:bg-glutify-panel-2"><X size={20} aria-hidden="true" /></button>
      </div>
      <div>
        <label htmlFor="spot-name" className="mb-1 block text-xs font-bold">Restaurant or cafe name</label>
        <input id="spot-name" value={draft.name} onChange={e => setDraft(d => ({ ...d, name: e.target.value }))} maxLength={Math.max(SPOT_FIELDS.name, initial.name.length)} required placeholder="e.g. A café to try" className={inputClass} />
      </div>
      <div>
        <label htmlFor="spot-city" className="mb-1 block text-xs font-bold">City or neighborhood</label>
        <input id="spot-city" value={draft.city} onChange={e => setDraft(d => ({ ...d, city: e.target.value }))} maxLength={Math.max(SPOT_FIELDS.city, initial.city.length)} required placeholder="e.g. Waterloo, ON" className={inputClass} />
      </div>
      <div>
        <label htmlFor="spot-notes" className="mb-1 block text-xs font-bold">Private notes (optional)</label>
        <textarea id="spot-notes" value={draft.note} onChange={e => setDraft(d => ({ ...d, note: e.target.value }))}
          maxLength={Math.max(SPOT_FIELDS.note, initial.note.length)} rows={3} placeholder="Menu details, questions to ask staff…" className={inputClass + " resize-y"} />
      </div>
      <fieldset>
        <legend className="mb-1.5 text-xs font-bold">Visit status</legend>
        <div className="grid grid-cols-3 gap-1.5">
          {(Object.keys(SPOT_STATUS) as (keyof typeof SPOT_STATUS)[]).map(status => (
            <label key={status} className={`flex min-h-11 cursor-pointer items-center justify-center gap-1 rounded-xl border px-1 text-[11px] font-semibold ${draft.status === status ? "border-glutify-ink bg-glutify-lime-soft" : "border-glutify-line"}`}>
              <input type="radio" name="spot-status" value={status} checked={draft.status === status} onChange={() => setDraft(d => ({ ...d, status }))} className="accent-[#687e00]" /> {SPOT_STATUS[status]}
            </label>
          ))}
        </div>
        <p className="mt-1.5 text-[11px] text-glutify-ink-dim">Visit status is not a food-safety rating.</p>
      </fieldset>
      {error && <p role="alert" className="rounded-lg bg-glutify-warn-bg p-2.5 text-xs font-semibold text-[#855500]">{error}</p>}
      <button type="submit" className={primaryClass + " w-full"}>{editing ? "Save changes" : "Add spot"}</button>
    </form>
  );
}

function SpotCard({ spot, onEdit, onRemove, removing, onCancelRemove }: {
  spot: FoodSpot; onEdit: () => void; onRemove: () => void; removing: boolean; onCancelRemove: () => void;
}) {
  return (
    <article className="rounded-2xl border border-glutify-line bg-white p-3.5">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-glutify-panel-2 text-glutify-ink-dim"><MapPin size={20} aria-hidden="true" /></span>
        <div className="min-w-0 flex-1">
          <h3 className="font-display break-words text-base font-extrabold leading-tight">{spot.name}</h3>
          <p className="mt-1 break-words text-xs text-glutify-ink-dim">{spot.city}</p>
        </div>
        <span className="max-w-[40%] shrink-0 rounded-full bg-glutify-panel-2 px-2.5 py-1.5 text-[11px] font-bold text-glutify-ink-dim">{SPOT_STATUS[spot.status]}</span>
      </div>
      {spot.note && <p className="mt-3 whitespace-pre-wrap break-words rounded-xl bg-glutify-panel-2 p-3 text-xs leading-relaxed text-glutify-ink-dim">{spot.note}</p>}
      {!removing ? (
        <div className="mt-3 grid grid-cols-3 gap-1.5">
          <a href={savedSpotMapsUrl(spot)} target="_blank" rel="noreferrer" className={secondaryClass + " !px-1.5 !text-xs"}><ArrowUpRight size={15} aria-hidden="true" /> Map</a>
          <button type="button" onClick={onEdit} aria-label={`Edit ${spot.name}`} className={secondaryClass + " !px-1.5 !text-xs"}><Pencil size={15} aria-hidden="true" /> Edit</button>
          <button type="button" onClick={onRemove} aria-label={`Remove ${spot.name}`} className={secondaryClass + " !px-1.5 !text-xs"}><Trash2 size={15} aria-hidden="true" /> Remove</button>
        </div>
      ) : (
        <div className="mt-3 rounded-xl bg-glutify-panel-2 p-3">
          <p className="text-xs font-semibold">Remove this spot and its notes from your device?</p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <button type="button" onClick={onCancelRemove} className={secondaryClass}>Cancel</button>
            <button type="button" onClick={onRemove} className="min-h-11 rounded-xl bg-[#9d2525] px-2 text-xs font-bold text-white">Remove spot</button>
          </div>
        </div>
      )}
    </article>
  );
}

export default function SpotsTab() {
  const [initial] = useState(loadSpots);
  const [spots, setSpots] = useState<FoodSpot[]>(initial.ok ? initial.spots : []);
  const [view, setView] = useState<"explore" | "saved">(initial.ok && initial.spots.length === 0 ? "explore" : "saved");
  const [city, setCity] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<SpotFilter>("all");
  const [form, setForm] = useState<{ draft: SpotDraft; id?: string } | null>(null);
  const [removing, setRemoving] = useState<string | null>(null);
  const [message, setMessage] = useState(initial.ok ? "" : initial.message);
  const [error, setError] = useState("");
  const visible = filterSpots(spots, query, filter);

  function changeView(next: "explore" | "saved") {
    setView(next); setForm(null); setRemoving(null); setMessage(""); setError("");
  }
  function openAdd() {
    changeView("saved");
    setForm({ draft: { name: "", city: city.trim(), note: "", status: "planned" } });
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  function openEdit(spot: FoodSpot) {
    changeView("saved");
    setForm({ id: spot.id, draft: { name: spot.name, city: spot.city, note: spot.note, status: spot.status } });
    // Form is positioned above the list; bring it into view after opening.
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  function submit(draft: SpotDraft) {
    const result = saveSpot(draft, form?.id);
    if (!result.ok) { setError(result.message); return; }
    setSpots(result.spots); setForm(null); setError(""); setFilter("all"); setQuery("");
    setMessage("Saved to this device.");
  }
  function confirmRemove(spot: FoodSpot) {
    if (removing !== spot.id) { setRemoving(spot.id); setMessage(""); return; }
    const result = removeSpot(spot.id);
    if (result.ok) { setSpots(result.spots); setRemoving(null); setMessage("Spot removed."); }
    else setMessage(result.message);
  }

  return (
    <div>
      <h2 className="font-display text-[25px] font-extrabold tracking-tight">Spots</h2>
      <p className="mb-4 mt-1 text-xs leading-relaxed text-glutify-ink-dim">Find places and save favourites.</p>
      <div className="mb-4 grid grid-cols-2 gap-1 rounded-2xl bg-glutify-panel-2 p-1.5" role="group" aria-label="Spots view">
        <button type="button" onClick={() => { if (view !== "explore") changeView("explore"); }} aria-pressed={view === "explore"} className={`flex min-h-11 items-center justify-center gap-2 rounded-xl text-sm font-bold ${view === "explore" ? "bg-white text-glutify-ink shadow-sm" : "text-glutify-ink-dim"}`}><Compass size={18} aria-hidden="true" /> Explore</button>
        <button type="button" onClick={() => { if (view !== "saved") changeView("saved"); }} aria-pressed={view === "saved"} className={`flex min-h-11 items-center justify-center gap-2 rounded-xl text-sm font-bold ${view === "saved" ? "bg-white text-glutify-ink shadow-sm" : "text-glutify-ink-dim"}`}><Bookmark size={17} aria-hidden="true" /> Saved ({spots.length})</button>
      </div>
      {view === "explore" ? <ExploreSpots city={city} setCity={setCity} onAdd={openAdd} /> : (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="max-w-[230px] flex-1 text-xs leading-relaxed text-glutify-ink-dim">Private bookmarks. Stored on this device only.</p>
            {!form && <button type="button" onClick={openAdd} className={primaryClass + " shrink-0 !py-2.5"}><Plus size={17} aria-hidden="true" /> Add a spot</button>}
          </div>
          {form && <SpotForm key={form.id ?? "new"} initial={form.draft} editing={!!form.id} error={error} onSave={submit} onCancel={() => { setForm(null); setError(""); }} />}
          {!form && message && <p role="status" className="rounded-xl bg-glutify-panel-2 p-3 text-xs font-semibold">{message}</p>}
          {!form && spots.length > 0 && (
            <>
              <div className="relative">
                <Search size={18} className="pointer-events-none absolute left-3 top-3.5 text-glutify-ink-dim" aria-hidden="true" />
                <input aria-label="Search saved spots" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search name, city or notes" className={inputClass + " pl-10"} />
              </div>
              <div role="group" aria-label="Filter saved spots" className="flex flex-wrap gap-1.5">
                {([["all", "All"], ["planned", "Want to try"], ["visited", "Visited"]] as const).map(([key, label]) => (
                  <button key={key} type="button" onClick={() => setFilter(key)} aria-pressed={filter === key}
                    className={`min-h-11 rounded-full border px-3 text-xs font-semibold ${filter === key ? "border-glutify-ink bg-glutify-lime-soft" : "border-glutify-line text-glutify-ink-dim"}`}>{label}</button>
                ))}
              </div>
              <p className="text-xs font-medium text-glutify-ink-dim" role="status">{visible.length} of {spots.length} saved</p>
              <div className="space-y-2.5">
                {visible.map(spot => <SpotCard key={spot.id} spot={spot} onEdit={() => openEdit(spot)} onRemove={() => confirmRemove(spot)} removing={removing === spot.id} onCancelRemove={() => setRemoving(null)} />)}
              </div>
              {visible.length === 0 && <p className="rounded-xl bg-glutify-panel-2 p-4 text-center text-sm text-glutify-ink-dim">No spots match your search or filter.</p>}
            </>
          )}
          {!spots.length && !form && <div className="rounded-2xl border border-dashed border-glutify-line px-4 py-7 text-center">
            <Bookmark size={29} strokeWidth={1.5} aria-hidden="true" className="mx-auto text-glutify-ink-dim" />
            <p className="mt-3 text-sm font-bold">Your list is empty</p>
            <p className="mx-auto mt-1 max-w-[220px] text-xs leading-relaxed text-glutify-ink-dim">Find a place to try, then save it with your own notes.</p>
            <button type="button" onClick={() => changeView("explore")} className={secondaryClass + " mt-3"}>Explore spots</button>
          </div>}
        </div>
      )}
      <DiningNote />
    </div>
  );
}
