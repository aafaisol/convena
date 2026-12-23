"use client";

import { useRef } from "react";

import { cn } from "@/lib/utils";

const LENGTH = 6;

export function OtpInput({
  value,
  onChange,
  invalid,
  disabled,
  describedBy,
}: {
  value: string;
  onChange: (next: string) => void;
  invalid?: boolean;
  disabled?: boolean;
  describedBy?: string;
}) {
  const refs = useRef<Array<HTMLInputElement | null>>([]);
  const digits = Array.from({ length: LENGTH }, (_, i) => value[i] ?? "");

  function focusAt(i: number) {
    const el = refs.current[Math.max(0, Math.min(LENGTH - 1, i))];
    el?.focus();
    el?.select();
  }

  /** Write digits starting at `index`, which also handles paste and SMS/email autofill. */
  function write(index: number, incoming: string) {
    const clean = incoming.replace(/\D/g, "");
    if (!clean) return;
    const next = digits.slice();
    let i = index;
    for (const ch of clean) {
      if (i >= LENGTH) break;
      next[i] = ch;
      i += 1;
    }
    onChange(next.join(""));
    focusAt(Math.min(i, LENGTH - 1));
  }

  return (
    <div role="group" aria-label="6-digit verification code" className="flex gap-2 sm:gap-3">
      {digits.map((digit, i) => (
        <input
          key={i}
          id={`otp-${i}`}
          ref={(el) => {
            refs.current[i] = el;
          }}
          value={digit}
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          aria-label={`Digit ${i + 1} of ${LENGTH}`}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          disabled={disabled}
          onFocus={(e) => e.currentTarget.select()}
          onChange={(e) => {
            const raw = e.target.value;
            if (raw === "") {
              const next = digits.slice();
              next[i] = "";
              onChange(next.join(""));
              return;
            }
            write(i, raw.length > 1 ? raw : raw.slice(-1));
          }}
          onKeyDown={(e) => {
            if (e.key === "Backspace" && !digits[i] && i > 0) {
              e.preventDefault();
              const next = digits.slice();
              next[i - 1] = "";
              onChange(next.join(""));
              focusAt(i - 1);
            } else if (e.key === "ArrowLeft") {
              e.preventDefault();
              focusAt(i - 1);
            } else if (e.key === "ArrowRight") {
              e.preventDefault();
              focusAt(i + 1);
            }
          }}
          onPaste={(e) => {
            e.preventDefault();
            write(0, e.clipboardData.getData("text"));
          }}
          className={cn(
            "h-14 w-0 min-w-0 flex-1 rounded-xl border bg-white text-center text-2xl font-bold text-[#14122B] outline-none transition-[border-color,box-shadow] focus-visible:border-[#6D28F2] focus-visible:ring-4 focus-visible:ring-[#6D28F2]/15 disabled:opacity-60 sm:h-16",
            invalid ? "border-[#E11D48]" : "border-[#E4DAF6]",
          )}
        />
      ))}
    </div>
  );
}
