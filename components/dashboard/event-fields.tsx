"use client";

import type { ReactNode } from "react";
import { CalendarDays, ChevronDown, type LucideIcon } from "lucide-react";

import { TIME_SLOTS } from "@/lib/validation/event";
import { cn } from "@/lib/utils";

import { formatDay } from "./event-preview";

export const control = "h-12 w-full rounded-xl border bg-white text-[15px] font-medium text-[#14122B] outline-none focus:ring-2 placeholder:font-normal placeholder:text-[#8A86A0]";
export const ok = "border-[#E4DAF6] focus:border-[#6D28F2] focus:ring-[#6D28F2]/25";
export const bad = "border-[#B42318] focus:ring-[#B42318]/25";

export function Req() {
  return (
    <>
      <span aria-hidden className="text-[#B42318]"> *</span>
      <span className="sr-only"> (required)</span>
    </>
  );
}

export function Field({ id, label, required, error, children, hint }: { id: string; label: string; required?: boolean; error?: string; children: ReactNode; hint?: string }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-bold text-[#14122B]">
        {label}
        {required && <Req />}
      </label>
      {children}
      {hint && !error && (
        <p id={`${id}-hint`} className="mt-1.5 text-xs text-[#5B5B70]">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-1.5 text-sm font-medium text-[#B42318]">
          {error}
        </p>
      )}
    </div>
  );
}

export const describe = (id: string, error?: string, hint?: string) => (error ? `${id}-error` : hint ? `${id}-hint` : undefined);

export function IconSelect({ id, Icon, value, onChange, placeholder, options, error, className }: { id: string; Icon: LucideIcon; value: string; onChange: (v: string) => void; placeholder?: string; options: readonly { value: string; label: string }[]; error?: string; className?: string }) {
  return (
    <div className={cn("relative", className)}>
      <Icon className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-[#14122B]" aria-hidden />
      <select
        id={id}
        value={value}
        aria-required
        aria-invalid={error ? true : undefined}
        aria-describedby={describe(id, error)}
        onChange={(e) => onChange(e.target.value)}
        className={cn(control, "cursor-pointer appearance-none pl-11 pr-10", !value && placeholder && "text-[#8A86A0]", error ? bad : ok)}
      >
        {placeholder && (
          <option value="" disabled>
            {placeholder}
          </option>
        )}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-[#14122B]" aria-hidden />
    </div>
  );
}

export function DateField({ id, value, onChange, error }: { id: string; value: string; onChange: (v: string) => void; error?: string }) {
  return (
    <div
      className={cn(
        "relative flex h-12 items-center gap-2 rounded-xl border bg-white px-3 text-sm font-medium focus-within:ring-2",
        error ? "border-[#B42318] focus-within:ring-[#B42318]/25" : "border-[#E4DAF6] focus-within:border-[#6D28F2] focus-within:ring-[#6D28F2]/25",
      )}
    >
      <CalendarDays className="size-[18px] shrink-0 text-[#14122B]" aria-hidden />
      <span className={cn("truncate", value ? "text-[#14122B]" : "font-normal text-[#8A86A0]")}>{value ? formatDay(value) : "Select date"}</span>
      {/* The real date input sits invisibly on top so the browser's own picker and keyboard entry still work. */}
      <input
        id={id}
        type="date"
        value={value}
        aria-required
        aria-invalid={error ? true : undefined}
        aria-describedby={describe(id, error)}
        onChange={(e) => onChange(e.target.value)}
        onClick={(e) => {
          try {
            e.currentTarget.showPicker?.();
          } catch {
            /* some browsers only allow this from the calendar icon */
          }
        }}
        className="absolute inset-0 size-full cursor-pointer opacity-0"
      />
    </div>
  );
}

export function TimeSelect({ id, value, onChange, error, slots = TIME_SLOTS }: { id: string; value: string; onChange: (v: string) => void; error?: string; slots?: readonly { value: string; label: string }[] }) {
  return (
    <div className="relative">
      <select
        id={id}
        value={value}
        aria-required
        aria-invalid={error ? true : undefined}
        aria-describedby={describe(id, error)}
        onChange={(e) => onChange(e.target.value)}
        className={cn(control, "cursor-pointer appearance-none pl-3 pr-8 text-sm", error ? bad : ok)}
      >
        {slots.map((s) => (
          <option key={s.value} value={s.value}>
            {s.label}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-[#14122B]" aria-hidden />
    </div>
  );
}

