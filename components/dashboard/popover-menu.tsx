"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";

import { cn } from "@/lib/utils";

/**
 * A small disclosure menu: a button that shows or hides a panel of links/buttons.
 * Closes on outside click, on Escape (returning focus to the trigger) and when an item is chosen.
 */
export function PopoverMenu({
  label,
  trigger,
  children,
  align = "right",
  triggerClassName,
  panelClassName,
}: {
  /** Accessible name of the trigger button */
  label: string;
  trigger: ReactNode;
  children: ReactNode;
  align?: "left" | "right";
  triggerClassName?: string;
  panelClassName?: string;
}) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left?: number; right?: number }>({ top: 0 });
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (root.current && !root.current.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    }
    const close = () => setOpen(false);
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    // The panel is fixed-position, so it must not drift away from its button.
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [open]);

  return (
    <div ref={root} className="relative">
      <button
        ref={button}
        type="button"
        aria-label={label}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => {
          const rect = button.current?.getBoundingClientRect();
          if (rect) {
            setPos({
              top: rect.bottom + 8,
              ...(align === "right" ? { right: window.innerWidth - rect.right } : { left: rect.left }),
            });
          }
          setOpen((value) => !value);
        }}
        className={triggerClassName}
      >
        {trigger}
      </button>
      <div
        id={panelId}
        hidden={!open}
        onClick={(event) => {
          // Close after choosing a link or button inside the panel.
          if ((event.target as HTMLElement).closest("a,button")) setOpen(false);
        }}
        className={cn(
          // fixed, so a scrolling table or card can't clip it
          "fixed z-50 min-w-48 rounded-xl border border-[#E4DAF6] bg-white p-1.5 shadow-[0_12px_32px_-12px_rgba(62,10,120,0.35)]",
          panelClassName,
        )}
        style={pos}
      >
        {children}
      </div>
    </div>
  );
}

export const menuItemClass =
  "flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium text-[#14122B] outline-none transition-colors hover:bg-[#F1EAFE] focus-visible:bg-[#F1EAFE] focus-visible:ring-2 focus-visible:ring-[#6D28F2]";
