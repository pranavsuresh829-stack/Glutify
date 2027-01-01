"use client";

import { ChangeEvent, useEffect, useRef, useState } from "react";
import { Camera, Upload, ScanBarcode, LoaderCircle } from "lucide-react";
import { BARCODE_PATTERN, decodeBarcodeFromFile, hasValidChecksum } from "../lib/barcodeScan";
import { CheckResult } from "../lib/types";
import { imageInputError } from "../lib/imageInput";
import type { IScannerControls } from "@zxing/browser";

const CODE_PATTERN = BARCODE_PATTERN;

export default function BarcodeTab({
  onResult, onReset, onChoosePhoto, onChooseText,
}: {
  onResult: (result: CheckResult) => void;
  onReset: () => void;
  onChoosePhoto: () => void;
  onChooseText: () => void;
}) {
  const [manualCode, setManualCode] = useState("");
  const [status, setStatus] = useState("");
  const [scanning, setScanning] = useState(false);
  const [busy, setBusy] = useState(false);
  const controlsRef = useRef<IScannerControls | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const requestRef = useRef<AbortController | null>(null);
  const generation = useRef(0);
  const cameraGeneration = useRef(0);
  const cameraStarting = useRef<number | null>(null);

  useEffect(() => () => {
    generation.current++;
    cameraGeneration.current++;
    requestRef.current?.abort();
    controlsRef.current?.stop();
    controlsRef.current = null;
  }, []);

  function invalidate() {
    generation.current++;
    requestRef.current?.abort();
    requestRef.current = null;
    setBusy(false);
    onReset();
  }

  async function runLookup(code: string) {
    invalidate();
    const id = generation.current;
    const controller = new AbortController();
    requestRef.current = controller;
    setBusy(true);
    setStatus(`Looking up ${code}…`);
    try {
      const { lookupBarcode } = await import("../lib/openFoodFacts");
      if (id !== generation.current) return;
      const { result, statusMessage } = await lookupBarcode(code, controller.signal, () => {
        if (id === generation.current) setStatus("Checking an additional product database…");
      });
      if (id !== generation.current) return;
      setStatus(statusMessage);
      if (result) onResult(result);
    } catch {
      if (id === generation.current) setStatus("Couldn't start the lookup. Try again or check the physical label with Photo or Text.");
    } finally {
      if (id === generation.current) {
        setBusy(false);
        requestRef.current = null;
      }
    }
  }

  function stopScanner() {
    cameraGeneration.current++;
    cameraStarting.current = null;
    controlsRef.current?.stop();
    controlsRef.current = null;
    setScanning(false);
  }

  async function startScanner() {
    if (cameraStarting.current !== null || scanning || busy) return;
    invalidate();
    if (!navigator.mediaDevices?.getUserMedia) {
      setStatus("Live camera is unavailable. Try a barcode photo or type its number.");
      return;
    }
    const id = ++cameraGeneration.current;
    cameraStarting.current = id;
    setScanning(true);
    setStatus("Requesting camera…");
    try {
      const { BrowserMultiFormatReader } = await import("@zxing/browser");
      const { BarcodeFormat, DecodeHintType } = await import("@zxing/library");
      if (id !== cameraGeneration.current) return;
      const hints = new Map();
      hints.set(DecodeHintType.POSSIBLE_FORMATS, [
        BarcodeFormat.EAN_13, BarcodeFormat.EAN_8, BarcodeFormat.UPC_A,
      ]);
      const reader = new BrowserMultiFormatReader(hints);
      const controls = await reader.decodeFromConstraints(
        { video: { facingMode: "environment" } }, videoRef.current ?? undefined,
        (result, _error, callbackControls) => {
          if (id !== cameraGeneration.current) { callbackControls.stop(); return; }
          if (!result) return;
          const code = result.getText().trim();
          if (!CODE_PATTERN.test(code) || !hasValidChecksum(code)) return;
          cameraGeneration.current++;
          callbackControls.stop();
          controlsRef.current = null;
          setScanning(false);
          setManualCode(code);
          void runLookup(code);
        }
      );
      if (id !== cameraGeneration.current) { controls.stop(); return; }
      controlsRef.current = controls;
      setStatus("Point the camera at the barcode. Keep it steady and in focus.");
    } catch (err) {
      if (id !== cameraGeneration.current) return;
      setScanning(false);
      controlsRef.current = null;
      const name = err instanceof Error ? err.name : "";
      setStatus(name === "NotAllowedError" || name === "SecurityError"
        ? "Camera permission was blocked. Try a barcode photo or type its number."
        : "Live camera couldn't start. Try a barcode photo or type its number.");
    } finally {
      if (cameraStarting.current === id) cameraStarting.current = null;
    }
  }

  async function handlePhotoUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";
    stopScanner();
    invalidate();
    const validationError = imageInputError(file);
    if (validationError) { setStatus(validationError); return; }
    const id = generation.current;
    setStatus("Reading barcode from photo…");
    setBusy(true);
    try {
      const code = await decodeBarcodeFromFile(file, "fileScanRegion");
      if (id !== generation.current) return;
      if (!code) {
        setStatus("Couldn't read a supported product barcode. Try a sharper photo or type the number.");
        return;
      }
      setManualCode(code);
      await runLookup(code);
    } catch {
      if (id === generation.current) setStatus("Couldn't read this image. Try again or type the barcode.");
    } finally {
      if (id === generation.current) setBusy(false);
    }
  }

  function handleManualLookup() {
    if (busy) return;
    stopScanner();
    invalidate();
    const code = manualCode.replace(/\s/g, "");
    if (!CODE_PATTERN.test(code) || !hasValidChecksum(code)) {
      setStatus("Invalid barcode. Check the number and check digit (8, 12, 13 or 14 digits).");
      return;
    }
    void runLookup(code);
  }

  return (
    <div>
      <div className="mb-4 flex items-start gap-3">
        <div className="flex-1">
          <h2 className="font-display text-[23px] font-extrabold tracking-tight">Scan a product</h2>
          <p className="mt-1 text-[13px] leading-snug text-glutify-ink-dim">Find the barcode on the package.</p>
        </div>
        <ScanBarcode size={27} className="mt-1 text-glutify-ink-dim" aria-hidden="true" />
      </div>
      <div className={`overflow-hidden rounded-2xl border border-glutify-line bg-glutify-panel-2 ${scanning ? "" : "hidden"}`}>
        <video
          ref={videoRef}
          muted
          playsInline
          className={`aspect-video w-full object-cover ${scanning ? "block" : "hidden"}`}
        />
      </div>
      <button
        onClick={startScanner}
        disabled={busy}
        className={`flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-glutify-ink px-4 py-3 text-[15px] font-extrabold text-glutify-lime transition active:scale-[0.98] disabled:opacity-60 ${scanning ? "hidden" : ""}`}
      >
        {busy ? <LoaderCircle size={20} className="motion-safe:animate-spin" aria-hidden="true" /> : <Camera size={20} aria-hidden="true" />} Start Camera
      </button>
      <button
        onClick={() => {
          stopScanner();
          setStatus("");
        }}
        className={`mt-3 w-full rounded-full border-[1.5px] border-glutify-line bg-transparent py-3 text-[13.5px] font-bold text-glutify-ink transition hover:border-glutify-ink ${scanning ? "" : "hidden"}`}
      >
        Stop Camera
      </button>
      <div role="status" className={`text-[13px] font-semibold leading-relaxed text-glutify-ink-dim ${status ? "mt-3 rounded-xl bg-glutify-panel-2 p-2.5" : ""}`}>
        {status}
      </div>
      {busy && <button type="button" onClick={() => { invalidate(); setStatus("Lookup cancelled. Try again or check the physical label."); }} className="mt-2 min-h-11 w-full rounded-xl border border-glutify-line py-2 text-sm font-bold">Cancel lookup</button>}
      {!busy && !scanning && status && /not found|no complete|failed|timed out|busy|unavailable|not enough|isn't enough|mismatched|couldn't|blocked|cancelled/i.test(status) && (
        <div className="mt-2 rounded-2xl border border-glutify-line bg-glutify-panel-2 p-3">
          <p className="text-xs font-semibold text-glutify-ink">You can still check the ingredients.</p>
          <div className="mt-2 flex gap-2">
            <button onClick={onChoosePhoto} className="min-h-11 flex-1 rounded-full bg-glutify-ink py-2.5 text-xs font-bold text-glutify-lime">Photo of label</button>
            <button onClick={onChooseText} className="min-h-11 flex-1 rounded-full border border-glutify-line bg-glutify-panel py-2.5 text-xs font-bold">Paste ingredients</button>
          </div>
        </div>
      )}

      <div className="my-3 flex items-center gap-2.5 text-xs font-medium text-glutify-ink-dim">
        <div className="h-px flex-1 bg-glutify-line" /> Other ways to look up <div className="h-px flex-1 bg-glutify-line" />
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handlePhotoUpload}
        className="peer sr-only"
        disabled={busy}
        id="barcode-photo-input"
      />
      <label
        htmlFor="barcode-photo-input"
        className="flex min-h-[50px] cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-[#bdbdaf] bg-glutify-panel-2 px-3 py-3 text-center text-[13px] font-bold text-glutify-ink transition hover:border-glutify-lime-deep hover:bg-glutify-lime-soft peer-focus-visible:ring-2 peer-focus-visible:ring-[#657b08]"
      >
        <Upload className="h-4 w-4 shrink-0" aria-hidden="true" /> Photograph or upload barcode
      </label>
      <div id="fileScanRegion" className="hidden" />
      <label htmlFor="manual-barcode" className="mt-4 block text-xs font-bold">Enter barcode number</label>
      <div className="mt-2 flex gap-2">
        <input
          value={manualCode}
          onChange={(e) => { stopScanner(); invalidate(); setStatus(""); setManualCode(e.target.value); }}
          id="manual-barcode" aria-label="Barcode number"
          onKeyDown={(e) => e.key === "Enter" && handleManualLookup()}
          inputMode="numeric"
          placeholder="8–14 digits"
          className="font-mono min-w-0 flex-1 rounded-xl border border-glutify-line bg-glutify-panel-2 px-3 py-3 text-base text-glutify-ink placeholder:text-glutify-ink-dim/60 focus:outline-none focus:border-glutify-lime-deep"
        />
        <button
          onClick={handleManualLookup}
          disabled={busy}
          className="flex-shrink-0 rounded-xl border border-glutify-ink bg-glutify-ink px-4 py-3 text-[13px] font-extrabold text-glutify-lime disabled:opacity-60"
        >
          Look up
        </button>
      </div>
      <details className="mt-3 text-xs text-glutify-ink-dim">
        <summary className="cursor-pointer font-semibold">Barcode scanning tips</summary>
        <p className="mt-2 leading-relaxed">Keep the code sharp and well-lit. Supported printed numbers: EAN-8, UPC-A, EAN-13 and GTIN-14. Short UPC-E codes may need an expanded UPC-A.</p>
      </details>
    </div>
  );
}
