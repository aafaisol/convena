"use client";

import { useRef, type ReactNode } from "react";
import { Pencil } from "lucide-react";

import { cn } from "@/lib/utils";
import { checkImage } from "@/lib/validation/settings";

/** A picture (or fallback) with a pencil button that opens the file chooser. Only previews the file in the browser. */
export function ImagePicker({
  label,
  src,
  fallback,
  rounded,
  onPick,
  onError,
  size = "size-28",
  describedBy,
}: {
  label: string;
  src: string | null;
  fallback: ReactNode;
  rounded: string;
  onPick: (url: string) => void;
  onError: (message: string | null) => void;
  size?: string;
  describedBy?: string;
}) {
  const input = useRef<HTMLInputElement>(null);

  return (
    <div className={cn("relative shrink-0", size)}>
      <div className={cn("size-full overflow-hidden", rounded)}>
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element -- a blob: preview URL, so next/image can't optimise it
          <img src={src} alt="" className="size-full object-cover" />
        ) : (
          fallback
        )}
      </div>
      <button
        type="button"
        aria-label={label}
        aria-describedby={describedBy}
        onClick={() => input.current?.click()}
        className="absolute -bottom-1 -right-1 grid size-8 place-items-center rounded-full border-2 border-white bg-[#6A12B8] text-white outline-none hover:bg-[#5B0FA0] focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:ring-offset-2"
      >
        <Pencil className="size-3.5" aria-hidden />
      </button>
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (!file) return;
          const problem = checkImage(file);
          onError(problem);
          if (!problem) onPick(URL.createObjectURL(file));
        }}
      />
    </div>
  );
}
