"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, CameraOff, CheckCircle2, Loader2, ScanLine, TriangleAlert, X, XCircle } from "lucide-react";

import { cn } from "@/lib/utils";

export type ScanResult = { tone: "ok" | "warn" | "error"; text: string; title?: string };
export type ScanMethod = "qr" | "manual";

type Detector = { detect: (src: CanvasImageSource) => Promise<{ rawValue: string }[]> };
type DetectorCtor = new (opts: { formats: string[] }) => Detector;

function beep(tone: ScanResult["tone"]) {
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.value = tone === "ok" ? 880 : tone === "warn" ? 520 : 200;
    g.gain.value = 0.08;
    o.connect(g).connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + (tone === "ok" ? 0.12 : 0.3));
    o.onended = () => void ctx.close();
  } catch {
    /* sound is a nicety */
  }
}

/**
 * Ticket scanner: the phone camera reads the QR code (BarcodeDetector where the browser has it, jsQR otherwise).
 * A text box below covers handheld scanners (they type the code and press Enter) and tickets that won't scan.
 */
export function ScannerDialog({ open, onClose, onScan }: { open: boolean; onClose: () => void; onScan: (code: string, method: ScanMethod) => Promise<ScanResult> }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const timer = useRef<number | null>(null);
  const busy = useRef(false);
  const last = useRef<{ code: string; at: number }>({ code: "", at: 0 });
  const onScanRef = useRef(onScan);
  onScanRef.current = onScan;

  const [code, setCode] = useState("");
  const [result, setResult] = useState<ScanResult | null>(null);
  const [cam, setCam] = useState<"idle" | "starting" | "on" | "error">("idle");
  const [camError, setCamError] = useState("");
  const [checking, setChecking] = useState(false);

  const handle = useCallback(async (value: string, method: ScanMethod) => {
    busy.current = true;
    setChecking(true);
    let r: ScanResult;
    try {
      r = await onScanRef.current(value, method);
    } catch {
      r = { tone: "error", text: "Something went wrong. Check your connection and try again." };
    }
    setResult(r);
    setChecking(false);
    beep(r.tone);
    if (navigator.vibrate) navigator.vibrate(r.tone === "ok" ? 80 : [120, 60, 120]);
    // Hold the result on screen for a moment before the next ticket can be read.
    window.setTimeout(() => (busy.current = false), 1400);
  }, []);

  const stopCamera = useCallback(() => {
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = null;
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    if (video.current) video.current.srcObject = null;
    setCam("idle");
  }, []);

  const startCamera = useCallback(async () => {
    setCamError("");
    if (!navigator.mediaDevices?.getUserMedia) {
      setCam("error");
      setCamError("This browser can't open the camera here. Camera scanning needs a secure (https) page. You can still type the ticket code below.");
      return;
    }
    setCam("starting");
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 } }, audio: false });
      stream.current = s;
      const v = video.current;
      if (!v) {
        s.getTracks().forEach((t) => t.stop());
        return;
      }
      v.srcObject = s;
      await v.play();
      setCam("on");

      const BD = (window as unknown as { BarcodeDetector?: DetectorCtor }).BarcodeDetector;
      const detector = BD ? new BD({ formats: ["qr_code"] }) : null;
      const jsQR = detector ? null : (await import("jsqr")).default;

      const tick = async () => {
        const vid = video.current;
        const cv = canvas.current;
        if (!vid || !cv || !stream.current) return;
        if (!busy.current && vid.readyState >= 2 && vid.videoWidth > 0) {
          let value: string | null = null;
          try {
            if (detector) {
              value = (await detector.detect(vid))[0]?.rawValue ?? null;
            } else if (jsQR) {
              const scale = Math.min(1, 640 / vid.videoWidth);
              cv.width = Math.round(vid.videoWidth * scale);
              cv.height = Math.round(vid.videoHeight * scale);
              const ctx = cv.getContext("2d", { willReadFrequently: true });
              if (ctx) {
                ctx.drawImage(vid, 0, 0, cv.width, cv.height);
                const img = ctx.getImageData(0, 0, cv.width, cv.height);
                value = jsQR(img.data, img.width, img.height, { inversionAttempts: "dontInvert" })?.data ?? null;
              }
            }
          } catch {
            /* a bad frame is skipped */
          }
          const now = Date.now();
          if (value) {
            // Holding the same ticket in front of the camera counts once. It counts again only after the camera has lost it for a moment.
            const again = value === last.current.code && now - last.current.at < 2500;
            last.current = { code: value, at: now };
            if (!again) void handle(value, "qr");
          }
        }
        timer.current = window.setTimeout(tick, 140);
      };
      void tick();
    } catch (e) {
      stopCamera();
      setCam("error");
      const name = e instanceof DOMException ? e.name : "";
      setCamError(
        name === "NotAllowedError"
          ? "Camera access was blocked. Allow the camera for this site in your browser settings, then tap Try again."
          : name === "NotFoundError"
            ? "No camera was found on this device. You can still type the ticket code below."
            : "We couldn't start the camera. You can still type the ticket code below.",
      );
    }
  }, [handle, stopCamera]);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) {
      setCode("");
      setResult(null);
      busy.current = false;
      last.current = { code: "", at: 0 };
      d.showModal();
      void startCamera();
    }
    if (!open && d.open) d.close();
    if (!open) stopCamera();
  }, [open, startCamera, stopCamera]);

  useEffect(() => stopCamera, [stopCamera]);

  async function submit() {
    const value = code.trim();
    if (!value) {
      setResult({ tone: "error", text: "Enter or scan a ticket code." });
      input.current?.focus();
      return;
    }
    setCode("");
    await handle(value, "manual");
    input.current?.focus();
  }

  const tones = {
    ok: { box: "bg-[#E4F7EE] text-[#0B7A3B]", Icon: CheckCircle2, title: "Checked in" },
    warn: { box: "bg-[#FFF1D6] text-[#9A5B00]", Icon: TriangleAlert, title: "Already used" },
    error: { box: "bg-[#FFE3E1] text-[#B42318]", Icon: XCircle, title: "Not valid" },
  } as const;

  return (
    <dialog
      ref={dialog}
      aria-labelledby="scan-title"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialog.current) onClose();
      }}
      className="m-auto max-h-[calc(100dvh-1rem)] w-[min(32rem,calc(100vw-1rem))] overflow-y-auto rounded-2xl border border-[#E4DAF6] bg-white p-0 text-[#14122B] shadow-2xl backdrop:bg-[#14122B]/50"
    >
      <div className="p-4 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#F1EAFE] text-[#6A12B8]">
            <ScanLine className="size-6" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <h2 id="scan-title" className="text-xl font-extrabold">
              Scan Attendee Ticket
            </h2>
            <p className="text-sm text-[#5B5B70]">Point the camera at the QR code on the ticket.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close scanner" className="grid size-9 shrink-0 place-items-center rounded-lg outline-none hover:bg-[#F1EAFE] focus-visible:ring-2 focus-visible:ring-[#6D28F2]">
            <X className="size-5" aria-hidden />
          </button>
        </div>

        <div className={cn("relative mt-4 aspect-[4/3] overflow-hidden rounded-2xl bg-[#14122B]", cam !== "on" && "grid place-items-center")}>
          <video ref={video} playsInline muted className={cn("size-full object-cover", cam !== "on" && "hidden")} />
          <canvas ref={canvas} className="hidden" />
          {cam === "on" && (
            <span aria-hidden className="pointer-events-none absolute inset-[18%] rounded-3xl border-4 border-white/80 shadow-[0_0_0_999px_rgba(20,18,43,0.35)]" />
          )}
          {cam === "starting" && (
            <p className="flex items-center gap-2 text-sm font-semibold text-white">
              <Loader2 className="size-4 animate-spin" aria-hidden /> Starting camera…
            </p>
          )}
          {cam === "error" && (
            <div className="px-6 text-center text-white">
              <CameraOff className="mx-auto size-8" aria-hidden />
              <p className="mt-2 text-sm">{camError}</p>
              <button type="button" onClick={() => void startCamera()} className="mt-3 inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-bold text-[#3E0A78] outline-none focus-visible:ring-2 focus-visible:ring-white">
                <Camera className="size-4" aria-hidden /> Try again
              </button>
            </div>
          )}
          {cam === "idle" && <CameraOff className="size-8 text-white/60" aria-hidden />}
          {checking && (
            <div className="absolute inset-0 grid place-items-center bg-[#14122B]/55">
              <Loader2 className="size-9 animate-spin text-white" aria-label="Checking ticket" />
            </div>
          )}
        </div>

        <div role="status" aria-live="polite" className="min-h-[5.5rem]">
          {result && (
            <div className={cn("mt-4 flex items-start gap-3 rounded-2xl px-4 py-4", tones[result.tone].box)}>
              {(() => {
                const Icon = tones[result.tone].Icon;
                return <Icon className="mt-0.5 size-7 shrink-0" aria-hidden />;
              })()}
              <div className="min-w-0">
                <p className="text-lg font-extrabold">{result.title ?? tones[result.tone].title}</p>
                <p className="text-sm font-semibold break-words">{result.text}</p>
              </div>
            </div>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
          className="mt-3"
        >
          <label htmlFor="scan-code" className="mb-1.5 block text-sm font-bold">
            Or type the ticket code
          </label>
          <div className="flex gap-2">
            <input
              id="scan-code"
              ref={input}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Code under the QR code"
              className="h-12 w-0 min-w-0 flex-1 rounded-xl border border-[#E4DAF6] px-4 font-medium outline-none placeholder:font-normal placeholder:text-[#8A86A0] focus:border-[#6D28F2] focus:ring-2 focus:ring-[#6D28F2]/25"
            />
            <button type="submit" disabled={checking} className="h-12 rounded-xl bg-gradient-to-r from-[#6A12B8] to-[#8B2BE0] px-5 text-sm font-bold text-white outline-none hover:opacity-90 focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:ring-offset-2 disabled:opacity-60">
              Check In
            </button>
          </div>
        </form>
      </div>
    </dialog>
  );
}
