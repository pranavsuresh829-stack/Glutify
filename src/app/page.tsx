"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { ScanBarcode, Camera, AlignLeft, Bell, BookOpen, MapPin, History, Share2, ArrowRight, ShieldCheck, Smartphone, HelpCircle } from "lucide-react";
import ConsentModal from "../components/ConsentModal";
import type { FeedbackCategory } from "../lib/feedback";
import BarcodeTab from "../components/BarcodeTab";
import { HeroMascot } from "../components/Mascot";
import { CheckResult } from "../lib/types";
import { ackConsent, hasAckedConsent, saveScan, setHistorySaved } from "../lib/storage";

function ToolLoading() {
  return <p role="status" className="min-h-16 py-5 text-center text-sm font-medium text-glutify-ink-dim">Loading…</p>;
}
// The scanner and first-use acknowledgement remain immediate. Other tools load when opened.
const FeedbackModal = dynamic(() => import("../components/FeedbackModal"), { loading: ToolLoading });
const ShareModal = dynamic(() => import("../components/ShareModal"), { loading: ToolLoading });
const ResultCard = dynamic(() => import("../components/ResultCard"), { loading: ToolLoading });
const PhotoLabelTab = dynamic(() => import("../components/PhotoLabelTab"), { loading: ToolLoading });
const TextTab = dynamic(() => import("../components/TextTab"), { loading: ToolLoading });
const GuideTab = dynamic(() => import("../components/GuideTab"), { loading: ToolLoading });
const SpotsTab = dynamic(() => import("../components/SpotsTab"), { loading: ToolLoading });
const RecallsTab = dynamic(() => import("../components/RecallsTab"), { loading: ToolLoading });
const HistoryTab = dynamic(() => import("../components/HistoryTab"), { loading: ToolLoading });

type TabId = "barcode" | "photo" | "text" | "guide" | "spots" | "history" | "recalls";

const SCAN_MODES = [
  { id: "barcode", label: "Barcode", icon: ScanBarcode },
  { id: "photo", label: "Photo", icon: Camera },
  { id: "text", label: "Text", icon: AlignLeft },
] as const;
const DESTINATIONS = [
  { id: "barcode", label: "Scan", icon: ScanBarcode },
  { id: "recalls", label: "Recalls", icon: Bell },
  { id: "spots", label: "Spots", icon: MapPin },
  { id: "history", label: "History", icon: History },
  { id: "guide", label: "Guide", icon: BookOpen },
] as const;

function subscribeToStorage(onChange: () => void) {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
}

export default function GlutifyPage() {
  const [activeTab, setActiveTab] = useState<TabId>("barcode");
  const [result, setResult] = useState<CheckResult | null>(null);
  const [currentScanId, setCurrentScanId] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [historyError, setHistoryError] = useState("");
  const [sessionAcknowledged, setSessionAcknowledged] = useState(false);
  const storedAcknowledgement = useSyncExternalStore(subscribeToStorage, hasAckedConsent, () => false);
  const needsConsent = !sessionAcknowledged && !storedAcknowledgement;
  const [showHelp, setShowHelp] = useState(false);
  const [exampleVersion, setExampleVersion] = useState(0);
  const [sampleResult, setSampleResult] = useState(false);
  const isScan = activeTab === "barcode" || activeTab === "photo" || activeTab === "text";
  const [feedback, setFeedback] = useState<FeedbackCategory | null>(null);
  const [showShare, setShowShare] = useState(false);
  const resultRef = useRef<HTMLDivElement>(null);
  const scannerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (result) resultRef.current?.scrollIntoView({ block: "start", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [result]);

  function resetResult() {
    setResult(null);
    setCurrentScanId(null);
    setHistoryError("");
    setSaved(false);
    setSampleResult(false);
  }

  function selectTab(id: TabId, example = false) {
    if (id === activeTab && !example) return;
    setExampleVersion(v => example ? v + 1 : 0);
    setActiveTab(id);
    resetResult();
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function handleResult(r: CheckResult, sample = false) {
    setResult(r);
    setSampleResult(sample);
    setHistoryError("");
    if (sample || r.verdict === "unknown") setCurrentScanId(null);
    else {
      const stored = saveScan(r);
      setCurrentScanId(stored.ok ? stored.id : null);
      if (!stored.ok) setHistoryError(stored.message);
    }
    setSaved(false);
  }

  function handleToggleSaved() {
    if (!currentScanId) return;
    const stored = setHistorySaved(currentScanId, !saved);
    if (stored.ok) { setSaved(s => !s); setHistoryError(""); }
    else setHistoryError(stored.message);
  }

  return (
    <div className="min-h-screen bg-glutify-bg">
      {(needsConsent || showHelp) && (
        <ConsentModal
          required={needsConsent}
          onAck={(example = false) => {
            ackConsent();
            setSessionAcknowledged(true);
            setShowHelp(false);
            if (example) selectTab("text", true);
          }}
          onClose={() => setShowHelp(false)}
        />
      )}
      {feedback && <FeedbackModal initialCategory={feedback} onClose={() => setFeedback(null)} />}
      {showShare && <ShareModal onClose={() => setShowShare(false)} />}

      <main className="glutify-main mx-auto max-w-[760px] sm:px-6">
        <header className="glutify-header flex items-center justify-between gap-2 px-4 pb-3 pt-4 sm:pt-6">
          <div className="flex min-w-0 items-center gap-2"><button aria-label="Glutify home" onClick={() => { selectTab("barcode"); window.scrollTo({ top: 0, behavior: "instant" }); }} className="font-display text-[29px] font-extrabold leading-none tracking-[-0.07em]">
            glut<span className="text-[#687e00]">ify</span><span className="text-glutify-ink">.</span>
          </button><span className="rounded-full border border-glutify-line px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-glutify-ink-dim">Beta</span></div>
          <div className="flex items-center gap-1.5">
            <button aria-label="How it works" onClick={() => setShowHelp(true)} className="flex min-h-11 min-w-11 items-center justify-center rounded-full text-glutify-ink-dim hover:bg-glutify-panel-2 hover:text-glutify-ink">
              <HelpCircle size={21} strokeWidth={1.8} aria-hidden="true" />
            </button>
            <button onClick={() => setShowShare(true)} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-glutify-line bg-white px-3.5 text-[13px] font-bold hover:border-glutify-ink">
              <Share2 size={16} aria-hidden="true" /> Share
            </button>
          </div>
        </header>

        <nav aria-label="Main navigation" className="glutify-nav z-30 border-glutify-line bg-glutify-panel sm:mx-4 sm:mb-5 sm:rounded-2xl sm:border sm:p-1.5">
          <div className="mx-auto grid max-w-[680px] grid-cols-5 gap-0.5 sm:gap-1">
            {DESTINATIONS.map(t => {
              const selected = t.id === "barcode" ? isScan : activeTab === t.id;
              return (
                <button key={t.id} onClick={() => selectTab(t.id)} aria-pressed={selected}
                  className={`flex min-h-[57px] min-w-0 flex-col items-center justify-center gap-1 rounded-xl px-1 py-1.5 text-[11px] font-semibold transition sm:min-h-11 sm:flex-row sm:gap-2 sm:text-sm ${selected ? "bg-glutify-lime-soft text-glutify-ink" : "text-glutify-ink-dim hover:bg-glutify-panel-2 hover:text-glutify-ink"}`}>
                  <t.icon size={21} strokeWidth={selected ? 2.3 : 1.8} aria-hidden="true" />
                  {t.label}
                </button>
              );
            })}
          </div>
        </nav>

        {isScan ? (
          <div className="mx-4 mb-4 flex items-center gap-3 rounded-[23px] bg-[#e1f672] px-4 py-4 min-[360px]:px-5 sm:gap-6 sm:px-7 sm:py-5">
            <div className="min-w-0 flex-1">
              <h1 className="font-display text-[24px] min-[360px]:text-[27px] font-extrabold leading-[1.03] tracking-[-0.05em] sm:text-[36px]">Gluten label checks,<br className="hidden sm:block" /> made simpler.</h1>
              <p className="mt-1.5 max-w-[360px] text-xs font-medium leading-relaxed text-[#394012] sm:text-sm">Check barcodes, labels or ingredients. No account needed.</p>
            </div>
            <div className="flex h-[62px] w-[62px] shrink-0 items-center justify-center rounded-full bg-[#eff9b0] min-[360px]:h-[76px] min-[360px]:w-[76px] sm:h-[108px] sm:w-[108px]">
              <HeroMascot className="h-full w-full" />
            </div>
          </div>
        ) : (
          <h1 className="sr-only">{DESTINATIONS.find(t => t.id === activeTab)?.label}</h1>
        )}

        {isScan && <p className="mx-4 mb-4 flex items-start gap-2 rounded-xl border border-glutify-line bg-glutify-panel px-3 py-2.5 text-xs leading-relaxed text-glutify-ink"><ShieldCheck size={16} aria-hidden="true" className="mt-0.5 shrink-0" /><span><strong>Beta · Ingredient screening only.</strong> Do not use these results to decide whether a food is safe to eat. Check the full physical label every time.</span></p>}
        <section ref={scannerRef} aria-label="Selected tool" className="mx-4 mb-4 scroll-mt-4 rounded-[22px] border border-glutify-line bg-glutify-panel p-4 sm:p-6">
          {isScan && (
            <nav aria-label="Check method" className="mb-4 grid grid-cols-3 gap-1 rounded-2xl bg-glutify-panel-2 p-1.5">
              {SCAN_MODES.map(t => (
                <button key={t.id} onClick={() => selectTab(t.id)} aria-pressed={activeTab === t.id}
                  className={`flex min-h-11 min-w-0 items-center justify-center gap-1.5 rounded-xl px-1 text-xs font-bold transition sm:text-sm ${activeTab === t.id ? "bg-glutify-panel text-glutify-ink shadow-sm" : "text-glutify-ink-dim hover:text-glutify-ink"}`}>
                  <t.icon size={17} strokeWidth={activeTab === t.id ? 2.3 : 1.8} aria-hidden="true" />
                  {t.label}
                </button>
              ))}
            </nav>
          )}
          {activeTab === "barcode" && <BarcodeTab onResult={handleResult} onReset={resetResult} onChoosePhoto={() => selectTab("photo")} onChooseText={() => selectTab("text")} />}
          {activeTab === "photo" && <PhotoLabelTab onResult={handleResult} onReset={resetResult} />}
          {activeTab === "text" && <TextTab key={exampleVersion} initialExample={exampleVersion > 0} onResult={handleResult} onReset={resetResult} />}
          {activeTab === "guide" && <GuideTab />}
          {activeTab === "recalls" && <RecallsTab />}
          {activeTab === "spots" && <SpotsTab />}
          {activeTab === "history" && <HistoryTab />}
        </section>

        {result && (
          <div ref={resultRef} className="mt-4 scroll-mt-4" role="region" aria-label="Ingredient check result" aria-live="polite">
            <ResultCard result={result} isSample={sampleResult} saved={saved} canSave={!!currentScanId} historyError={historyError} onToggleSaved={handleToggleSaved} onCheckLabel={() => { selectTab("photo"); scannerRef.current?.scrollIntoView({ block: "start" }); }} />
            {!sampleResult && <button type="button" onClick={() => setFeedback("ingredient")} className="mx-4 mb-2 flex min-h-11 items-center text-xs font-semibold text-glutify-ink-dim underline underline-offset-4 hover:text-glutify-ink">Report an issue with this result</button>}
          </div>
        )}

        {isScan && !result && (
          <div className="mx-4 mb-4 divide-y divide-glutify-line overflow-hidden rounded-2xl border border-glutify-line bg-white">
            {activeTab !== "text" && <button onClick={() => selectTab("text", true)} className="flex w-full items-center gap-3 p-3.5 text-left hover:bg-glutify-panel-2">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-glutify-lime-soft"><AlignLeft size={20} aria-hidden="true" /></span>
              <span className="min-w-0 flex-1"><span className="block text-sm font-bold">Try a sample label</span><span className="mt-0.5 block text-xs text-glutify-ink-dim">See how an ingredient check works.</span></span>
              <ArrowRight size={17} className="shrink-0" aria-hidden="true" />
            </button>}
            <button onClick={() => selectTab("recalls")} className="flex w-full items-center gap-3 p-3.5 text-left hover:bg-glutify-panel-2">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-glutify-warn-bg text-[#895500]"><Bell size={20} aria-hidden="true" /></span>
              <span className="min-w-0 flex-1"><span className="block text-sm font-bold">Canadian food recalls</span><span className="mt-0.5 block text-xs text-glutify-ink-dim">Browse official gluten and wheat notices.</span></span>
              <ArrowRight size={17} className="shrink-0" aria-hidden="true" />
            </button>
          </div>
        )}
        <details className="mx-4 mb-5 rounded-2xl border border-glutify-line bg-white p-3.5 text-sm">
          <summary className="cursor-pointer font-bold"><Smartphone size={17} className="mr-2 inline" aria-hidden="true" /> Add Glutify to your phone</summary>
          <p className="mt-2 text-xs leading-relaxed text-glutify-ink-dim">On iPhone, open Glutify in Safari, tap Share, then Add to Home Screen. On Android, open your browser menu and choose Add to Home screen or Install app if available. Internet access is required for barcode and recall lookups.</p>
        </details>
        <div className="mx-4 border-t border-glutify-line pt-4 text-xs leading-relaxed text-glutify-ink-dim">
          <strong className="text-glutify-ink">Important:</strong> Glutify is an informational tool,
          not medical advice and not a substitute for reading the actual product label. It checks
          ingredient text against a keyword list and can be wrong, incomplete, or out of date. It
          does not detect cross-contamination and cannot guarantee a product is safe. Always read
          the physical label, confirm with the manufacturer, and if you have celiac disease or a
          food allergy, follow the guidance of a qualified medical professional. You use Glutify at
          your own risk.
        </div>

        <footer className="mx-4 mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-bold text-glutify-ink-dim">
          <button type="button" onClick={() => setFeedback("other")} className="min-h-11 underline underline-offset-4 hover:text-glutify-ink">Send feedback</button>
          <Link href="/about" className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-glutify-ink">About Glutify</Link>
          <Link href="/privacy" className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-glutify-ink">Privacy Policy</Link>
        </footer>
      </main>
    </div>
  );
}
