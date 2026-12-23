"use client";

import { useState } from "react";
import { Heart } from "lucide-react";

import { cn } from "@/lib/utils";

/* Local toggle only. Persisting favourites comes with auth. */
export function FavouriteButton({ title }: { title: string }) {
  const [saved, setSaved] = useState(false);

  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={`Save ${title}`}
      onClick={() => setSaved((v) => !v)}
      className="relative z-10 inline-flex size-9 items-center justify-center rounded-full bg-black/25 text-white backdrop-blur-sm transition-colors hover:bg-black/40 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
    >
      <Heart
        className={cn(
          "size-5 transition-colors",
          saved && "fill-[#FF4D8D] text-[#FF4D8D]",
        )}
        aria-hidden
      />
    </button>
  );
}
