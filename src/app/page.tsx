"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { ScanBarcode, Camera, AlignLeft, Bell, BookOpen, MapPin, History, Share2, ArrowRight, ShieldCheck, Smartphone } from "lucide-react";
import ConsentModal from "../components/ConsentModal";
import FeedbackModal from "../components/FeedbackModal";
import ResultCard from "../components/ResultCard";
import BarcodeTab from "../components/BarcodeTab";
import PhotoLabelTab from "../components/PhotoLabelTab";
import TextTab from "../components/TextTab";
import GuideTab from "../components/GuideTab";
import SpotsTab from "../components/SpotsTab";
import RecallsTab from "../components/RecallsTab";
import HistoryTab from "../components/HistoryTab";
import { HeroMascot } from "../components/Mascot";
import { CheckResult } from "../lib/types";
import { ackConsent, hasAckedConsent, saveScan, setHistorySaved } from "../lib/storage";

type TabId = "barcode" | "photo" | "text" | "guide" | "spots" | "history" | "recalls";

const TABS = [
  { id: "barcode", label: "Barcode", icon: ScanBarcode },
  { id: "photo", label: "Photo", icon: Camera },
  { id: "text", label: "Text", icon: AlignLeft },
  { id: "recalls", label: "Recalls", icon: Bell },
  { id: "guide", label: "Guide", icon: BookOpen },
  { id: "spots", label: "Spots", icon: MapPin },
  { id: "history", label: "History", icon: History },
] as const;
const PUBLIC_URL = "https://glutify.vercel.app/";

function subscribeToStorage(onChange: () => void) {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
}

export default function GlutifyPage() {
  const [activeTab, setActiveTab] = useState<TabId>("barcode");
  const [result, setResult] = useState<CheckResult | null>(null);
  const [currentScanId, setCurrentScanId] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [sessionAcknowledged, setSessionAcknowledged] = useState(false);
  const storedAcknowledgement = useSyncExternalStore(subscribeToStorage, hasAckedConsent, () => false);
  const showConsent = !sessionAcknowledged && !storedAcknowledgement;
  const [showFeedback, setShowFeedback] = useState(false);
  const [shareStatus, setShareStatus] = useState("");
  const resultRef = useRef<HTMLDivElement>(null);
  const scannerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (result) resultRef.current?.scrollIntoView({ block: "start", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [result]);

  async function shareGlutify() {
    setShareStatus("");
    try {
      if (navigator.share) {
        await navigator.share({ title: "Glutify", text: "Check ingredient labels and browse Canadian food recalls.", url: PUBLIC_URL });
        return;
      }
      await navigator.clipboard.writeText(PUBLIC_URL);
      setShareStatus("Public Glutify link copied!");
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
      setShareStatus("Share this link: " + PUBLIC_URL);
    }
  }

  function resetResult() {
    setResult(null);
    setCurrentScanId(null);
    setSaved(false);
  }

  function selectTab(id: TabId) {
    setActiveTab(id);
    resetResult();
  }

  function handleResult(r: CheckResult) {
    setResult(r);
    setCurrentScanId(r.verdict === "unknown" ? null : saveScan(r));
    setSaved(false);
  }

  function handleToggleSaved() {
    if (!currentScanId) return;
    setHistorySaved(currentScanId, !saved);
    setSaved((s) => !s);
  }

  return (
    <div className="min-h-screen bg-glutify-bg">
      {showConsent && (
        <ConsentModal
          onAck={() => {
            ackConsent();
            setSessionAcknowledged(true);
          }}
        />
      )}
      {showFeedback && <FeedbackModal onClose={() => setShowFeedback(false)} />}

      <main className="mx-auto max-w-[760px] pb-12 sm:px-6">
        <header className="flex items-center justify-between px-5 pb-3 pt-4 sm:px-4 sm:pt-6">
          <button aria-label="Glutify home" onClick={() => { selectTab("barcode"); window.scrollTo({ top: 0 }); }} className="font-display text-[29px] font-extrabold leading-none tracking-[-0.07em]">
            glut<span className="text-[#687e00]">ify</span><span className="text-glutify-ink">.</span>
          </button>
          <button onClick={shareGlutify} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-glutify-line bg-white px-4 text-sm font-bold hover:border-glutify-ink">
            <Share2 size={16} aria-hidden="true" /> Share
          </button>
        </header>
        {shareStatus && <p role="status" className="mx-4 mb-2 break-all text-xs font-medium text-glutify-ink-dim">{shareStatus}</p>}

        <div className="relative mx-4 mb-4 overflow-hidden rounded-[26px] bg-[#e1f672] px-5 py-5 sm:px-8 sm:py-7">
          <div className="relative flex items-center gap-2">
            <div className="min-w-0 flex-1">
              <h1 className="font-display text-[24px] font-extrabold leading-[1.04] min-[360px]:text-[29px] tracking-[-0.05em] sm:text-[43px]">
                Gluten label checks,<br className="hidden sm:block" /> made simpler.
              </h1>
              <p className="mt-2.5 max-w-[380px] text-[13px] font-medium leading-relaxed text-[#394012] sm:text-[15px]">
                Scan a barcode, read an ingredients label or explore Canadian food recalls.
              </p>
              <p className="mt-3 flex items-center gap-1.5 text-[11px] font-bold text-[#394012] sm:text-xs"><ShieldCheck size={15} className="shrink-0" aria-hidden="true" /> Free to use. No account needed.</p>
            </div>
            <div className="flex w-[64px] min-[360px]:w-[94px] flex-shrink-0 items-center justify-center rounded-full bg-[#eff9b0] sm:w-[158px]">
              <HeroMascot className="h-[64px] w-[64px] min-[360px]:h-[94px] min-[360px]:w-[94px] sm:h-[158px] sm:w-[158px]" />
            </div>
          </div>
        </div>

        <nav aria-label="Glutify tools" className="mx-4 mb-3.5 space-y-2">
          <div className="grid grid-cols-3 gap-2">
            {TABS.slice(0, 3).map(t => (
              <button key={t.id} onClick={() => selectTab(t.id)} aria-pressed={activeTab === t.id}
                className={`flex min-h-[62px] min-w-0 flex-col items-center justify-center gap-1 rounded-2xl border px-1 py-2 text-[13px] font-bold transition sm:flex-row sm:gap-2 ${activeTab === t.id ? "border-glutify-ink bg-glutify-ink text-glutify-lime shadow-sm" : "border-glutify-line bg-glutify-panel text-glutify-ink hover:border-glutify-ink"}`}>
                <t.icon size={21} strokeWidth={1.9} aria-hidden="true" />
                {t.label}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {TABS.slice(3).map(t => (
              <button key={t.id} onClick={() => selectTab(t.id)} aria-pressed={activeTab === t.id}
                className={`flex min-h-11 min-w-0 items-center justify-center gap-1 rounded-xl border px-0.5 text-[11px] font-semibold transition min-[380px]:text-xs sm:gap-2 sm:text-sm ${activeTab === t.id ? "border-glutify-ink bg-glutify-ink text-glutify-lime" : "border-glutify-line bg-glutify-panel text-glutify-ink-dim hover:border-glutify-ink"}`}>
                <t.icon size={15} aria-hidden="true" className="shrink-0" /> {t.label}
              </button>
            ))}
          </div>
        </nav>

        <section ref={scannerRef} aria-label="Selected tool" className="mx-4 mb-4 scroll-mt-4 rounded-[22px] border border-glutify-line bg-glutify-panel p-4 shadow-[0_3px_20px_rgba(40,40,20,0.035)] sm:p-6">
          {activeTab === "barcode" && <BarcodeTab onResult={handleResult} onReset={resetResult} onChoosePhoto={() => selectTab("photo")} onChooseText={() => selectTab("text")} />}
          {activeTab === "photo" && <PhotoLabelTab onResult={handleResult} onReset={resetResult} />}
          {activeTab === "text" && <TextTab onResult={handleResult} onReset={resetResult} />}
          {activeTab === "guide" && <GuideTab />}
          {activeTab === "recalls" && <RecallsTab />}
          {activeTab === "spots" && <SpotsTab />}
          {activeTab === "history" && <HistoryTab />}
        </section>

        {result && (
          <div ref={resultRef} className="mt-4 scroll-mt-4" role="region" aria-label="Ingredient check result" aria-live="polite">
            <ResultCard result={result} saved={saved} onToggleSaved={handleToggleSaved} onCheckLabel={() => { selectTab("photo"); scannerRef.current?.scrollIntoView({ block: "start" }); }} />
          </div>
        )}

        {activeTab === "barcode" && !result && (
          <button onClick={() => selectTab("recalls")} className="mx-4 mb-4 flex w-[calc(100%-2rem)] items-center gap-3 rounded-2xl border border-glutify-line bg-white p-3.5 text-left hover:border-glutify-ink">
            <span className="rounded-xl bg-glutify-warn-bg p-2.5 text-[#895500]"><Bell size={20} aria-hidden="true" /></span>
            <span className="min-w-0 flex-1"><span className="block text-sm font-bold">Canadian food recalls</span><span className="mt-0.5 block text-xs text-glutify-ink-dim">Browse official gluten and wheat notices.</span></span>
            <ArrowRight size={18} className="shrink-0" aria-hidden="true" />
          </button>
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
          <button type="button" onClick={() => setShowFeedback(true)} className="min-h-11 underline underline-offset-4 hover:text-glutify-ink">Send feedback</button>
          <Link href="/privacy" className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-glutify-ink">Privacy Policy</Link>
        </footer>
      </main>
    </div>
  );
}
