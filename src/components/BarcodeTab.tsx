"use client";

import { ChangeEvent, useEffect, useRef, useState } from "react";
import { Upload } from "lucide-react";
import { lookupBarcode } from "../lib/openFoodFacts";
import { BARCODE_PATTERN, decodeBarcodeFromFile, hasValidChecksum } from "../lib/barcodeScan";
import { CheckResult } from "../lib/types";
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
  const cameraStarting = useRef(false);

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
    const { result, statusMessage } = await lookupBarcode(code, controller.signal, () => {
      if (id === generation.current) setStatus("Checking an additional product database…");
    });
    if (id !== generation.current) return;
    setBusy(false);
    setStatus(statusMessage);
    requestRef.current = null;
    if (result) onResult(result);
  }

  function stopScanner() {
    cameraGeneration.current++;
    controlsRef.current?.stop();
    controlsRef.current = null;
    setScanning(false);
  }

  async function startScanner() {
    if (cameraStarting.current || scanning || busy) return;
    invalidate();
    if (!navigator.mediaDevices?.getUserMedia) {
      setStatus("Live camera is unavailable. Try a barcode photo or type its number.");
      return;
    }
    const id = ++cameraGeneration.current;
    cameraStarting.current = true;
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
      cameraStarting.current = false;
    }
  }

  async function handlePhotoUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";
    stopScanner();
    invalidate();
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
      <h2 className="mb-3.5 text-xs font-bold uppercase tracking-wide text-glutify-ink-dim">
        Live Camera Scan
      </h2>
      <div className="overflow-hidden rounded-2xl border-[1.5px] border-glutify-line bg-glutify-panel-2">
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
        className={`mt-3 w-full rounded-full bg-glutify-ink py-4 text-[14.5px] font-extrabold tracking-tight text-glutify-lime transition active:scale-[0.98] ${scanning ? "hidden" : ""}`}
      >
        Start Camera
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
      <div role="status" className="mt-2.5 min-h-[16px] text-[12.5px] font-semibold text-glutify-ink-dim">
        {status}
      </div>
      {!busy && !scanning && status && /not found|no complete|failed|timed out/i.test(status) && (
        <div className="mt-2 rounded-2xl border border-glutify-line bg-glutify-panel-2 p-3">
          <p className="text-xs font-semibold text-glutify-ink">You can still check the ingredients.</p>
          <div className="mt-2 flex gap-2">
            <button onClick={onChoosePhoto} className="flex-1 rounded-full bg-glutify-ink py-2.5 text-xs font-bold text-glutify-lime">Photo of label</button>
            <button onClick={onChooseText} className="flex-1 rounded-full border border-glutify-line bg-glutify-panel py-2.5 text-xs font-bold">Paste ingredients</button>
          </div>
        </div>
      )}

      <div className="my-5 flex items-center gap-3 text-[11px] font-bold uppercase tracking-wide text-glutify-ink-dim">
        <div className="h-px flex-1 bg-glutify-line" />
        or
        <div className="h-px flex-1 bg-glutify-line" />
      </div>

      <h2 className="mb-3.5 text-xs font-bold uppercase tracking-wide text-glutify-ink-dim">
        Scan Barcode From Photo
      </h2>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handlePhotoUpload}
        className="sr-only"
        disabled={busy}
        id="barcode-photo-input"
      />
      <label
        htmlFor="barcode-photo-input"
        className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-glutify-line bg-glutify-panel-2 py-9 text-center text-[13.5px] font-semibold text-glutify-ink-dim transition hover:border-glutify-lime-deep hover:bg-glutify-lime-soft hover:text-glutify-ink"
      >
        <Upload className="h-4 w-4" />
        Tap to photograph or upload the barcode
      </label>
      <div id="fileScanRegion" className="hidden" />
      <div className="mt-2 text-[11.5px] text-glutify-ink-dim">
        If live camera is blocked, try an image instead. Get the barcode in focus, filling most of the frame.
      </div>

      <div className="mt-3.5 flex gap-2 border-t border-dashed border-glutify-line pt-3.5">
        <input
          value={manualCode}
          onChange={(e) => { stopScanner(); invalidate(); setStatus(""); setManualCode(e.target.value); }}
          aria-label="Barcode number"
          onKeyDown={(e) => e.key === "Enter" && handleManualLookup()}
          inputMode="numeric"
          placeholder="Or type the barcode number"
          className="font-mono min-w-0 flex-1 rounded-full border-[1.5px] border-glutify-line bg-glutify-panel-2 px-4 py-3 text-sm text-glutify-ink placeholder:text-glutify-ink-dim/60 focus:outline-none focus:border-glutify-lime-deep"
        />
        <button
          onClick={handleManualLookup}
          disabled={busy}
          className="flex-shrink-0 rounded-full border-[1.5px] border-glutify-ink bg-glutify-ink px-5 py-3 text-[13px] font-extrabold text-glutify-lime"
        >
          Look up
        </button>
      </div>
      <div className="mt-2 text-[11.5px] text-glutify-ink-dim">
        Supported printed numbers: EAN-8, UPC-A, EAN-13 and GTIN-14. Short UPC-E codes may need an expanded UPC-A.
      </div>
    </div>
  );
}
