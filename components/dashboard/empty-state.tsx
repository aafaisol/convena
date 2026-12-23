import Link from "next/link";
import type { LucideIcon } from "lucide-react";

/** Shown where a page has no data yet. */
export function EmptyState({
  Icon,
  title,
  text,
  href,
  cta,
}: {
  Icon: LucideIcon;
  title: string;
  text: string;
  href?: string;
  cta?: string;
}) {
  return (
    <div className="rounded-2xl border border-dashed border-[#D9CCF2] bg-white px-6 py-14 text-center">
      <span aria-hidden className="mx-auto grid size-14 place-items-center rounded-2xl bg-[#F1EAFE] text-[#6D28F2]">
        <Icon className="size-7" />
      </span>
      <h2 className="mt-4 text-lg font-extrabold text-[#14122B]">{title}</h2>
      <p className="mx-auto mt-1 max-w-md text-sm text-[#5B5B70]">{text}</p>
      {href && cta && (
        <Link
          href={href}
          className="mt-5 inline-flex h-11 items-center justify-center rounded-xl bg-gradient-to-r from-[#6A12B8] to-[#7B1FD0] px-5 text-sm font-bold text-white outline-none hover:opacity-90 focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:ring-offset-2"
        >
          {cta}
        </Link>
      )}
    </div>
  );
}
