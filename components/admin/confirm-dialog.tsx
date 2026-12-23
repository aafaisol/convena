"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { TriangleAlert } from "lucide-react";

/**
 * A yes/no confirmation in a native <dialog>, for actions that are hard to undo.
 * Escape and clicking the backdrop cancel. Focus starts on Cancel, so Enter never confirms by accident.
 */
export function ConfirmDialog({
  open,
  title,
  children,
  confirmLabel,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  children: ReactNode;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      cancel.current?.focus();
    }
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={dialog}
      aria-labelledby="confirm-title"
      onClose={onCancel}
      onClick={(e) => {
        if (e.target === dialog.current) onCancel();
      }}
      className="m-auto w-[min(26rem,calc(100vw-2rem))] rounded-2xl border border-[#E4DAF6] bg-white p-0 text-[#14122B] shadow-2xl backdrop:bg-[#14122B]/50"
    >
      <div className="p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#FFE3E1] text-[#B42318]">
            <TriangleAlert className="size-6" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 id="confirm-title" className="text-xl font-extrabold">
              {title}
            </h2>
            <div className="mt-1.5 text-sm leading-relaxed text-[#4A4862]">{children}</div>
          </div>
        </div>
        <div className="mt-6 flex justify-end gap-3">
          <button
            ref={cancel}
            type="button"
            onClick={onCancel}
            className="h-11 rounded-xl border border-[#E4DAF6] bg-white px-5 text-sm font-bold text-[#14122B] outline-none hover:bg-[#F6F1FD] focus-visible:ring-2 focus-visible:ring-[#6D28F2]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="h-11 rounded-xl bg-[#B42318] px-5 text-sm font-bold text-white outline-none hover:bg-[#9A1D14] focus-visible:ring-2 focus-visible:ring-[#B42318] focus-visible:ring-offset-2"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  );
}
