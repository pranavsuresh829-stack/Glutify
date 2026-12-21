"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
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

const TABS: { id: TabId; label: string }[] = [
  { id: "barcode", label: "Barcode" },
  { id: "photo", label: "Photo" },
  { id: "text", label: "Text" },
  { id: "recalls", label: "Recalls" },
  { id: "guide", label: "Guide" },
  { id: "spots", label: "Spots" },
  { id: "history", label: "History" },
];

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
  const resultRef = useRef<HTMLDivElement>(null);
  const scannerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (result) resultRef.current?.scrollIntoView({ block: "start", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [result]);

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

      <div className="mx-auto max-w-[560px] pb-[70px]">
        <nav className="mx-auto flex max-w-[560px] animate-fade-up items-center justify-between px-[22px] pb-3.5 pt-5">
          <div className="font-display text-[23px] font-extrabold tracking-tight">
            glut<span className="text-glutify-lime-deep">ify</span>
          </div>
          <button onClick={() => { selectTab("barcode"); scannerRef.current?.scrollIntoView({ block: "start" }); }} className="rounded-full bg-glutify-ink px-[17px] py-2.5 text-[12.5px] font-bold text-glutify-lime">
            Scan now
          </button>
        </nav>

        <div
          className="relative mx-4 mb-6 mt-1 animate-fade-up overflow-hidden rounded-[30px] px-6 py-7 [animation-delay:80ms]"
          style={{ background: "linear-gradient(150deg, #d9f24b 0%, #ecf9ad 90%)" }}
        >
          <div className="relative flex items-center gap-2.5">
            <div className="min-w-0 flex-1">
              <h1 className="font-display text-[30px] font-extrabold leading-[1.02] tracking-tight sm:text-[38px]">
                Gluten label checks, made simpler.
              </h1>
              <p className="mt-3 text-sm font-medium leading-relaxed text-[#3a3a12]">
                Check a barcode or ingredient label, and browse Canadian food recall notices. No account needed.
              </p>
            </div>
            <div className="flex w-28 flex-shrink-0 justify-center sm:w-[142px]">
              <HeroMascot className="h-[116px] w-[116px] sm:h-40 sm:w-40" />
            </div>
          </div>
        </div>

        <nav aria-label="Glutify tools" className="mx-4 mb-4 space-y-2 animate-fade-up [animation-delay:160ms]">
          <div className="grid grid-cols-3 gap-2">
            {TABS.slice(0, 3).map(t => (
              <button key={t.id} onClick={() => selectTab(t.id)} aria-pressed={activeTab === t.id}
                className={`min-w-0 rounded-2xl border-[1.5px] px-2 py-3 text-[13.5px] font-bold transition ${activeTab === t.id ? "border-glutify-ink bg-glutify-ink text-glutify-lime" : "border-glutify-line bg-glutify-panel text-glutify-ink-dim hover:border-glutify-ink"}`}>
                {t.label}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {TABS.slice(3).map(t => (
              <button key={t.id} onClick={() => selectTab(t.id)} aria-pressed={activeTab === t.id}
                className={`min-w-0 rounded-full border px-1 py-2.5 text-xs font-bold transition ${activeTab === t.id ? "border-glutify-ink bg-glutify-ink text-glutify-lime" : "border-glutify-line bg-glutify-panel text-glutify-ink-dim hover:border-glutify-ink"}`}>
                {t.label}
              </button>
            ))}
          </div>
        </nav>

        <div ref={scannerRef} className="mx-4 mb-4 animate-fade-up rounded-[20px] border-[1.5px] border-glutify-line bg-glutify-panel p-[22px] [animation-delay:160ms]">
          {activeTab === "barcode" && <BarcodeTab onResult={handleResult} onReset={resetResult} onChoosePhoto={() => selectTab("photo")} onChooseText={() => selectTab("text")} />}
          {activeTab === "photo" && <PhotoLabelTab onResult={handleResult} onReset={resetResult} />}
          {activeTab === "text" && <TextTab onResult={handleResult} onReset={resetResult} />}
          {activeTab === "guide" && <GuideTab />}
          {activeTab === "recalls" && <RecallsTab />}
          {activeTab === "spots" && <SpotsTab />}
          {activeTab === "history" && <HistoryTab />}
        </div>

        <button type="button"
          onClick={() => setShowFeedback(true)}
          className="mx-auto mt-5 block cursor-pointer text-center text-[12.5px] font-bold text-glutify-ink-dim underline decoration-1 underline-offset-[3px] hover:text-glutify-ink"
        >
          Found something wrong? Send feedback
        </button>

        {result && (
          <div ref={resultRef} className="mt-4 scroll-mt-4" role="region" aria-label="Ingredient check result" aria-live="polite">
            <ResultCard result={result} saved={saved} onToggleSaved={handleToggleSaved} onCheckLabel={() => { selectTab("photo"); scannerRef.current?.scrollIntoView({ block: "start" }); }} />
          </div>
        )}

        <div className="mt-2.5 px-[26px] text-center text-[11.5px] leading-relaxed text-glutify-ink-dim">
          <strong className="text-glutify-ink">Important:</strong> Glutify is an informational tool,
          not medical advice and not a substitute for reading the actual product label. It checks
          ingredient text against a keyword list and can be wrong, incomplete, or out of date. It
          does not detect cross-contamination and cannot guarantee a product is safe. Always read
          the physical label, confirm with the manufacturer, and if you have celiac disease or a
          food allergy, follow the guidance of a qualified medical professional. You use Glutify at
          your own risk.
        </div>

        <Link
          href="/privacy"
          className="mt-3 block text-center text-[11.5px] font-bold text-glutify-ink-dim underline decoration-1 underline-offset-[3px] hover:text-glutify-ink"
        >
          Privacy Policy
        </Link>
      </div>
    </div>
  );
}
