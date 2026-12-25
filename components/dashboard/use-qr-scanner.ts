"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type Detector = { detect: (src: CanvasImageSource) => Promise<{ rawValue: string }[]> };
type DetectorCtor = new (opts: { formats: string[] }) => Detector;

export type CamState = "idle" | "starting" | "on" | "error";

/**
 * Camera QR reading shared by the pop-up scanner and the check-in screen.
 * BarcodeDetector where the browser has it, jsQR otherwise. `onCode` gets each ticket once: holding the same
 * ticket in view counts once, and the camera pauses while a result is on screen (`busy`).
 */
export function useQrScanner(onCode: (value: string) => void | Promise<void>) {
  const video = useRef<HTMLVideoElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const timer = useRef<number | null>(null);
  /** Set true while a code is being checked; the caller clears it (usually after a short hold) with `release`. */
  const busy = useRef(false);
  const last = useRef<{ code: string; at: number }>({ code: "", at: 0 });
  const onCodeRef = useRef(onCode);
  onCodeRef.current = onCode;

  const [cam, setCam] = useState<CamState>("idle");
  const [camError, setCamError] = useState("");
  const [torch, setTorch] = useState<"none" | "off" | "on">("none");

  const hold = useCallback((ms = 1400) => {
    window.setTimeout(() => (busy.current = false), ms);
  }, []);

  const stop = useCallback(() => {
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = null;
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    if (video.current) video.current.srcObject = null;
    setTorch("none");
    setCam("idle");
  }, []);

  const start = useCallback(async () => {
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
      const caps = (s.getVideoTracks()[0]?.getCapabilities?.() ?? {}) as { torch?: boolean };
      setTorch(caps.torch ? "off" : "none");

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
            const again = value === last.current.code && now - last.current.at < 2500;
            last.current = { code: value, at: now };
            if (!again) void onCodeRef.current(value);
          }
        }
        timer.current = window.setTimeout(tick, 140);
      };
      void tick();
    } catch (e) {
      stop();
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
  }, [stop]);

  /** Phone flashlight, where the camera supports it. */
  const toggleTorch = useCallback(async () => {
    const track = stream.current?.getVideoTracks()[0];
    if (!track) return;
    const next = torch !== "on";
    try {
      await track.applyConstraints({ advanced: [{ torch: next } as MediaTrackConstraintSet] });
      setTorch(next ? "on" : "off");
    } catch {
      setTorch("none");
    }
  }, [torch]);

  const reset = useCallback(() => {
    busy.current = false;
    last.current = { code: "", at: 0 };
  }, []);

  useEffect(() => stop, [stop]);

  return { video, canvas, busy, cam, camError, torch, start, stop, hold, reset, toggleTorch };
}
