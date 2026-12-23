import type { ReactNode } from "react";
import { ChevronDown, type LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

export function inputClass(invalid?: boolean) {
  return cn(
    "h-14 w-full rounded-xl border bg-white px-4 text-base text-[#14122B] placeholder:text-[#6B6B80] outline-none transition-[border-color,box-shadow] focus-visible:border-[#6D28F2] focus-visible:ring-4 focus-visible:ring-[#6D28F2]/15 disabled:opacity-60",
    invalid ? "border-[#E11D48]" : "border-[#E4DAF6]",
  );
}

export const wrapperFocusClass =
  "focus-within:border-[#6D28F2] focus-within:ring-4 focus-within:ring-[#6D28F2]/15";

export function Field({
  id,
  label,
  required,
  error,
  hint,
  className,
  children,
}: {
  id: string;
  label: string;
  required?: boolean;
  error?: string;
  hint?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-2 block text-[0.95rem] font-semibold text-[#14122B]">
        {label}
        {required && (
          <span aria-hidden className="ml-1 text-[#E11D48]">
            *
          </span>
        )}
        {!required && <span className="ml-1.5 font-normal text-[#5B5B70]">(optional)</span>}
      </label>
      {children}
      {hint && !error && (
        <p id={`${id}-hint`} className="mt-1.5 text-sm text-[#5B5B70]">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-1.5 text-sm font-medium text-[#BE123C]">
          {error}
        </p>
      )}
    </div>
  );
}

/** Text input with a leading icon. */
export function IconInput({
  Icon,
  invalid,
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & {
  Icon: LucideIcon;
  invalid?: boolean;
}) {
  return (
    <div className="relative">
      <Icon
        className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-[#5B5B70]"
        aria-hidden
      />
      <input
        {...props}
        aria-invalid={invalid || undefined}
        className={cn(inputClass(invalid), "pl-12", className)}
      />
    </div>
  );
}

export function SelectInput({
  invalid,
  children,
  className,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement> & { invalid?: boolean }) {
  return (
    <div className="relative">
      <select
        {...props}
        aria-invalid={invalid || undefined}
        className={cn(inputClass(invalid), "appearance-none pr-11", className)}
      >
        {children}
      </select>
      <ChevronDown
        className="pointer-events-none absolute top-1/2 right-4 size-5 -translate-y-1/2 text-[#5B5B70]"
        aria-hidden
      />
    </div>
  );
}
