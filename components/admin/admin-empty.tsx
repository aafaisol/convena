import type { LucideIcon } from "lucide-react";

/** Shown on an admin page when there is nothing in the database yet. */
export function AdminEmpty({ Icon, title, text }: { Icon: LucideIcon; title: string; text: string }) {
  return (
    <div className="mx-auto max-w-[96rem]">
      <div className="rounded-2xl border border-dashed border-[#D9CCF2] bg-white px-6 py-16 text-center">
        <span aria-hidden className="mx-auto grid size-14 place-items-center rounded-2xl bg-[#F1EAFE] text-[#6A12B8]">
          <Icon className="size-7" strokeWidth={1.75} />
        </span>
        <p className="mt-4 text-lg font-extrabold text-[#14122B]">{title}</p>
        <p className="mx-auto mt-1 max-w-md text-sm text-[#5B5B70]">{text}</p>
      </div>
    </div>
  );
}
